import type { Platform } from "@prisma/client";
import prisma from "./prisma";
import { endpoints } from "./env";
import { decryptSecret, encryptSecret } from "./secrets";
import { absoluteUrl } from "./storage";
import type { PublishResult } from "./publish";
import type { Hours } from "./categories";

/**
 * Google Business Profile. Google has to approve the project before these calls work:
 * https://developers.google.com/my-business/content/prereqs
 */

async function send(url: string, token: string, init: RequestInit = {}) {
    return fetch(url, {
        ...init,
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...init.headers },
        signal: AbortSignal.timeout(20_000),
        cache: "no-store",
    });
}

/** A working access token, renewed when the old one is about to run out. Null means the owner must reconnect. */
export async function googleToken(platform: Platform): Promise<string | null> {
    const fresh = platform.tokenExpiry && platform.tokenExpiry.getTime() > Date.now() + 60_000;
    if (fresh) {
        const token = decryptSecret(platform.accessToken);
        if (token) return token;
    }
    const refresh = decryptSecret(platform.refreshToken);
    if (!refresh) return null;
    const res = await fetch(`${endpoints.googleOauth()}/token`, {
        method: "POST",
        body: new URLSearchParams({
            client_id: process.env.GOOGLE_CLIENT_ID || "",
            client_secret: process.env.GOOGLE_CLIENT_SECRET || "",
            refresh_token: refresh,
            grant_type: "refresh_token",
        }),
        signal: AbortSignal.timeout(15_000),
    }).catch(() => null);
    if (!res?.ok) return null;
    const data = (await res.json()) as { access_token: string; expires_in?: number };
    await prisma.platform.update({
        where: { id: platform.id },
        data: {
            accessToken: encryptSecret(data.access_token),
            tokenExpiry: new Date(Date.now() + (data.expires_in || 3600) * 1000),
        },
    });
    return data.access_token;
}

export interface GoogleLocation {
    account: string;
    externalId: string;
    name: string;
    address: string;
    phone: string | null;
    website: string | null;
    categories: string[];
    placeId: string | null;
    reviewUrl: string | null;
}

export async function listLocations(token: string): Promise<GoogleLocation[]> {
    const found: GoogleLocation[] = [];
    const accounts: string[] = [];
    let page = "";
    do {
        const res = await send(`${endpoints.googleAccounts()}/accounts?pageSize=20${page && `&pageToken=${page}`}`, token);
        if (!res.ok) throw new Error(`Google accounts: ${res.status}`);
        const data = await res.json();
        accounts.push(...(data.accounts || []).map((a: { name: string }) => a.name));
        page = data.nextPageToken || "";
    } while (page);

    const mask = "name,title,storefrontAddress,phoneNumbers,websiteUri,categories,metadata";
    for (const account of accounts) {
        page = "";
        do {
            const res = await send(
                `${endpoints.googleInfo()}/${account}/locations?readMask=${mask}&pageSize=100${page && `&pageToken=${page}`}`,
                token,
            );
            if (!res.ok) throw new Error(`Google locations: ${res.status}`);
            const data = await res.json();
            for (const loc of data.locations || []) {
                const a = loc.storefrontAddress;
                found.push({
                    account,
                    externalId: loc.name,
                    name: loc.title || "Unnamed",
                    address: a ? [...(a.addressLines || []), a.locality, a.administrativeArea, a.postalCode].filter(Boolean).join(", ") : "",
                    phone: loc.phoneNumbers?.primaryPhone || null,
                    website: loc.websiteUri || null,
                    categories: [
                        loc.categories?.primaryCategory?.displayName,
                        ...(loc.categories?.additionalCategories || []).map((c: { displayName: string }) => c.displayName),
                    ].filter(Boolean),
                    placeId: loc.metadata?.placeId || null,
                    reviewUrl: loc.metadata?.newReviewUri || null,
                });
            }
            page = data.nextPageToken || "";
        } while (page);
    }
    return found;
}

/** Reviews and posts need the account in the path: accounts/1/locations/2. */
export const locationPath = (platform: Pick<Platform, "extAccountId">, externalId: string) =>
    externalId.startsWith("accounts/") ? externalId : `${platform.extAccountId}/${externalId}`;

const STARS: Record<string, number> = { ONE: 1, TWO: 2, THREE: 3, FOUR: 4, FIVE: 5 };

export interface GoogleReview {
    externalId: string;
    reviewer: string;
    reviewerImg: string | null;
    rating: number;
    content: string;
    reviewDate: Date;
    reply: string | null;
    repliedAt: Date | null;
}

export async function fetchReviews(token: string, path: string): Promise<GoogleReview[]> {
    const reviews: GoogleReview[] = [];
    let page = "";
    // 10 pages of 50 is plenty for a shop, and keeps one run short.
    for (let i = 0; i < 10; i++) {
        const res = await send(`${endpoints.googleBusiness()}/${path}/reviews?pageSize=50${page && `&pageToken=${page}`}`, token);
        if (!res.ok) throw new Error(`Google reviews: ${res.status}`);
        const data = await res.json();
        for (const r of data.reviews || []) {
            const rating = STARS[r.starRating];
            if (!rating) continue;
            reviews.push({
                externalId: r.name || `${path}/reviews/${r.reviewId}`,
                reviewer: r.reviewer?.displayName || "Google user",
                reviewerImg: r.reviewer?.profilePhotoUrl || null,
                rating,
                content: r.comment || "",
                reviewDate: new Date(r.createTime),
                reply: r.reviewReply?.comment || null,
                repliedAt: r.reviewReply?.updateTime ? new Date(r.reviewReply.updateTime) : null,
            });
        }
        page = data.nextPageToken || "";
        if (!page) break;
    }
    return reviews;
}

export async function sendReviewReply(token: string, reviewName: string, comment: string): Promise<PublishResult> {
    const res = await send(`${endpoints.googleBusiness()}/${reviewName}/reply`, token, {
        method: "PUT",
        body: JSON.stringify({ comment }),
    }).catch(() => null);
    if (res?.ok) return { ok: true, id: reviewName };
    console.error("[google] reply refused", res?.status, (await res?.text())?.slice(0, 300));
    return { ok: false, error: `Google did not accept the reply${res ? ` (${res.status})` : ""}` };
}

export async function createGooglePost(token: string, path: string, caption: string, imageUrl?: string | null): Promise<PublishResult> {
    const res = await send(`${endpoints.googleBusiness()}/${path}/localPosts`, token, {
        method: "POST",
        body: JSON.stringify({
            languageCode: "en-IN",
            summary: caption.slice(0, 1500),
            topicType: "STANDARD",
            ...(imageUrl ? { media: [{ mediaFormat: "PHOTO", sourceUrl: absoluteUrl(imageUrl) }] } : {}),
        }),
    }).catch(() => null);
    if (res?.ok) return { ok: true, id: (await res.json()).name };
    console.error("[google] post refused", res?.status, (await res?.text())?.slice(0, 300));
    return { ok: false, error: `Google did not accept the post${res ? ` (${res.status})` : ""}` };
}

// ─── The profile itself ───

export interface GoogleProfile {
    name: string;
    description: string;
    phone: string;
    website: string;
    categories: string[];
    /** { mon: ["10:00","20:00"] | null, ... } */
    hours: Hours;
    photos: number | null;
    pendingEdits: boolean;
}

const WEEK = { MONDAY: "mon", TUESDAY: "tue", WEDNESDAY: "wed", THURSDAY: "thu", FRIDAY: "fri", SATURDAY: "sat", SUNDAY: "sun" } as const;
type GoogleTime = { hours?: number; minutes?: number };
const toClock = (t: GoogleTime = {}) => `${String(t.hours ?? 0).padStart(2, "0")}:${String(t.minutes ?? 0).padStart(2, "0")}`;
const fromClock = (t: string) => ({ hours: Number(t.slice(0, 2)), minutes: Number(t.slice(3)) });

export async function getProfile(token: string, account: string, location: string): Promise<GoogleProfile> {
    const mask = "title,profile,phoneNumbers,websiteUri,categories,regularHours,metadata";
    const [res, media] = await Promise.all([
        send(`${endpoints.googleInfo()}/${location}?readMask=${mask}`, token),
        send(`${endpoints.googleBusiness()}/${account}/${location}/media?pageSize=1`, token).catch(() => null),
    ]);
    if (!res.ok) throw new Error(`Google profile: ${res.status}`);
    const data = await res.json();
    const periods: { openDay: keyof typeof WEEK; openTime?: GoogleTime; closeTime?: GoogleTime }[] = data.regularHours?.periods || [];
    const hours: Hours = {};
    if (periods.length > 0) {
        for (const day of Object.values(WEEK)) hours[day] = null;
        // A day with a lunch break has two periods. The first opening and the last closing are shown.
        for (const p of periods) {
            const day = WEEK[p.openDay];
            const [open, close] = [toClock(p.openTime), toClock(p.closeTime)];
            const known = hours[day];
            hours[day] = known ? [open < known[0] ? open : known[0], close > known[1] ? close : known[1]] : [open, close];
        }
    }
    return {
        name: data.title || "",
        description: data.profile?.description || "",
        phone: data.phoneNumbers?.primaryPhone || "",
        website: data.websiteUri || "",
        categories: [data.categories?.primaryCategory, ...(data.categories?.additionalCategories || [])].filter(Boolean).map((c: { displayName: string }) => c.displayName),
        hours,
        photos: media?.ok ? ((await media.json()).totalMediaItemCount ?? 0) : null,
        pendingEdits: !!data.metadata?.hasPendingEdits,
    };
}

export interface ProfileChange {
    description?: string;
    phone?: string;
    website?: string;
    hours?: Hours;
}

/** Changes only the parts that are given. Runs when the owner presses Save, never by itself. */
export async function updateProfile(token: string, location: string, change: ProfileChange): Promise<PublishResult> {
    const body: Record<string, unknown> = {};
    const mask: string[] = [];
    if (change.description !== undefined) {
        body.profile = { description: change.description };
        mask.push("profile.description");
    }
    if (change.phone !== undefined) {
        body.phoneNumbers = { primaryPhone: change.phone };
        mask.push("phoneNumbers.primaryPhone");
    }
    if (change.website !== undefined) {
        body.websiteUri = change.website;
        mask.push("websiteUri");
    }
    if (change.hours !== undefined) {
        const days = Object.entries(WEEK);
        body.regularHours = {
            periods: days.flatMap(([name, key]) => {
                const day = change.hours![key];
                return day ? [{ openDay: name, openTime: fromClock(day[0]), closeDay: name, closeTime: fromClock(day[1]) }] : [];
            }),
        };
        mask.push("regularHours");
    }
    const res = await send(`${endpoints.googleInfo()}/${location}?updateMask=${mask.join(",")}`, token, { method: "PATCH", body: JSON.stringify(body) }).catch(() => null);
    if (res?.ok) return { ok: true, id: location };
    const problem = await res?.json().catch(() => null);
    console.error("[google] profile change refused", res?.status, JSON.stringify(problem)?.slice(0, 400));
    const detail = problem?.error?.details?.[0]?.errorDetails?.[0]?.message || problem?.error?.message;
    return { ok: false, error: `Google did not accept the change${detail ? `: ${String(detail).slice(0, 200)}` : ""}` };
}

// ─── Results, as Google counts them ───

const METRICS = {
    BUSINESS_IMPRESSIONS_MOBILE_MAPS: "views",
    BUSINESS_IMPRESSIONS_DESKTOP_MAPS: "views",
    BUSINESS_IMPRESSIONS_MOBILE_SEARCH: "views",
    BUSINESS_IMPRESSIONS_DESKTOP_SEARCH: "views",
    CALL_CLICKS: "calls",
    BUSINESS_DIRECTION_REQUESTS: "directions",
    WEBSITE_CLICKS: "website",
} as const;
type Counted = "views" | "calls" | "directions" | "website";

export interface Performance {
    now: Record<Counted, number>;
    before: Record<Counted, number>;
    /** Views per day, oldest first. */
    daily: { day: string; views: number }[];
}

/**
 * The last 28 full days and the 28 before. Google's counts are about three days behind.
 * They are read when someone looks and are not stored: Google does not allow keeping or combining them.
 */
export async function getPerformance(token: string, location: string, today = new Date()): Promise<Performance> {
    const day = (ago: number) => new Date(today.getTime() - ago * 86_400_000);
    const [start, middle, end] = [day(59), day(31), day(4)];
    const params = new URLSearchParams();
    for (const m of Object.keys(METRICS)) params.append("dailyMetrics", m);
    for (const [name, d] of [["startDate", start], ["endDate", end]] as const) {
        params.set(`dailyRange.${name}.year`, String(d.getUTCFullYear()));
        params.set(`dailyRange.${name}.month`, String(d.getUTCMonth() + 1));
        params.set(`dailyRange.${name}.day`, String(d.getUTCDate()));
    }
    const res = await send(`${endpoints.googlePerformance()}/${location}:fetchMultiDailyMetricsTimeSeries?${params}`, token);
    if (!res.ok) throw new Error(`Google performance: ${res.status}`);
    const data = await res.json();

    const iso = (d: Date) => d.toISOString().slice(0, 10);
    const zero = () => ({ views: 0, calls: 0, directions: 0, website: 0 });
    const result: Performance = { now: zero(), before: zero(), daily: Array.from({ length: 28 }, (_, i) => ({ day: iso(day(31 - i)), views: 0 })) };
    const byDay = new Map(result.daily.map((d) => [d.day, d]));
    interface Series {
        dailyMetric: keyof typeof METRICS;
        timeSeries?: { datedValues?: { date: { year: number; month: number; day: number }; value?: string }[] };
    }
    const series: Series[] = (data.multiDailyMetricTimeSeries || []).flatMap((m: { dailyMetricTimeSeries?: Series[] }) => m.dailyMetricTimeSeries || []);
    for (const s of series) {
        const kind = METRICS[s.dailyMetric];
        if (!kind) continue;
        for (const v of s.timeSeries?.datedValues || []) {
            const count = Number(v.value || 0);
            const date = iso(new Date(Date.UTC(v.date.year, v.date.month - 1, v.date.day)));
            result[date >= iso(middle) ? "now" : "before"][kind] += count;
            const bucket = kind === "views" && byDay.get(date);
            if (bucket) bucket.views += count;
        }
    }
    return result;
}

export interface FoundBy {
    term: string;
    /** Google hides small numbers. Then only "fewer than" is known. */
    count: number;
    fewerThan: boolean;
}

/** What people typed before Google showed them this business, in the last full month. */
export async function getSearchTerms(token: string, location: string, today = new Date()): Promise<{ month: string; terms: FoundBy[] }> {
    const month = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 1, 1));
    const params = new URLSearchParams({ pageSize: "100" });
    for (const name of ["startMonth", "endMonth"]) {
        params.set(`monthlyRange.${name}.year`, String(month.getUTCFullYear()));
        params.set(`monthlyRange.${name}.month`, String(month.getUTCMonth() + 1));
    }
    const res = await send(`${endpoints.googlePerformance()}/${location}/searchkeywords/impressions/monthly?${params}`, token);
    if (!res.ok) throw new Error(`Google search terms: ${res.status}`);
    const data = await res.json();
    const terms = (data.searchKeywordsCounts || []).map((k: { searchKeyword: string; insightsValue?: { value?: string; threshold?: string } }) => ({
        term: k.searchKeyword,
        count: Number(k.insightsValue?.value ?? k.insightsValue?.threshold ?? 0),
        fewerThan: k.insightsValue?.value === undefined,
    }));
    terms.sort((a: FoundBy, b: FoundBy) => Number(a.fewerThan) - Number(b.fewerThan) || b.count - a.count);
    return { month: month.toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" }), terms: terms.slice(0, 30) };
}
