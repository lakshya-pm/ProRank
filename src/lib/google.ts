import type { Platform } from "@prisma/client";
import prisma from "./prisma";
import { endpoints } from "./env";
import { decryptSecret, encryptSecret } from "./secrets";
import { absoluteUrl } from "./storage";
import type { PublishResult } from "./publish";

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
