import type { Location, Product, Shop } from "@prisma/client";
import prisma from "./prisma";
import { ApiError } from "./http";
import { COIN_COSTS, PLANS } from "./plans";
import { activePlan, withCoins } from "./billing";
import { writeCaption, writeReply, type ShopFacts } from "./ai";
import { auditListing, type Check } from "./audit";
import { configured } from "./env";
import type { WeeklyReport } from "./email";
import { price } from "./countries";
import { publishPost } from "./publish";
import { change } from "./ranking";
import { publishReply, syncReviews } from "./reviews";
import { latestScans, listingOf, rivalsOf, runScan } from "./scans";
import { reviewLink } from "./shops";
import { daysAgo } from "./utils";

type FullShop = Shop & { products: Product[] };

// ─── What to do next ───

export interface Activity {
    postsLastWeek: number;
    unansweredReviews: number;
    waitingChats: number;
    terms: number;
    /** The strongest businesses in the newest rank check. */
    rivals: { reviews: number }[];
    social: boolean;
}

export type Task = Omit<Check, "points" | "has">;

/**
 * The next steps, most useful first, and a score for the Google listing.
 * Every item is checked against real data. Without a linked listing there is no score.
 */
export function growthPlan(shop: FullShop, activity: Activity): { score: number | null; tasks: Task[] } {
    const listing = listingOf(shop);
    const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
    const daily: Task[] = [
        {
            id: "chats",
            title: `Answer ${plural(activity.waitingChats, "WhatsApp chat")}`,
            why: "The assistant handed these over to you.",
            done: activity.waitingChats === 0,
            href: "/dashboard/whatsapp",
        },
        {
            id: "replies",
            title: `Reply to ${plural(activity.unansweredReviews, "Google review")}`,
            why: "Everyone who looks you up can read your reply.",
            done: activity.unansweredReviews === 0,
            href: "/dashboard/reviews",
        },
    ];
    if (!listing) {
        const link = { id: "link", title: "Find your business on Google Maps", why: "Everything else starts from your Google listing.", done: false, href: "/dashboard/connections" };
        return { score: null, tasks: [link, ...daily.filter((t) => !t.done)] };
    }
    const { score, checks } = auditListing(listing, activity.rivals);
    const setup: Task[] = [
        {
            id: "term",
            title: "Choose a search to rank for",
            why: "Pick what customers type, and see where you show up.",
            done: activity.terms > 0,
            href: "/dashboard/ranking",
        },
        ...[...checks].sort((a, b) => b.points - a.points),
        {
            id: "post",
            title: "Share one post this week",
            why: "It shows customers, and Google, that you are active.",
            done: !activity.social || activity.postsLastWeek > 0,
            href: "/dashboard/posts",
        },
        {
            id: "catalogue",
            title: "List at least 5 products or services",
            why: "Posts and WhatsApp answers are written from this list.",
            done: shop.products.length >= 5,
            href: "/dashboard/catalogue",
        },
        {
            id: "qr",
            title: "Put your review QR at the counter",
            why: "It needs your Google review link first.",
            done: !!reviewLink(shop),
            href: "/dashboard/connections",
        },
    ];
    const tasks = [...daily, ...setup];
    return { score, tasks: [...tasks.filter((t) => !t.done), ...tasks.filter((t) => t.done)] };
}

export async function shopActivity(shop: Pick<Shop, "id" | "locationId" | "ownerId">): Promise<Activity> {
    const [postsLastWeek, unansweredReviews, waitingChats, terms, scan, plan] = await Promise.all([
        prisma.post.count({ where: { shopId: shop.id, createdAt: { gte: daysAgo(7) }, status: { not: "FAILED" } } }),
        shop.locationId ? prisma.review.count({ where: { locationId: shop.locationId, reply: null } }) : 0,
        prisma.conversation.count({ where: { shopId: shop.id, needsOwner: true } }),
        prisma.searchTerm.count({ where: { shopId: shop.id } }),
        prisma.rankScan.findFirst({ where: { shopId: shop.id }, orderBy: { createdAt: "desc" } }),
        activePlan(shop.ownerId),
    ]);
    return { postsLastWeek, unansweredReviews, waitingChats, terms, rivals: scan ? rivalsOf(scan) : [], social: PLANS[plan.id].social };
}

/** What goes into the Monday email. */
export async function weeklyReport(shop: FullShop): Promise<WeeklyReport> {
    const [activity, scans, drafts] = await Promise.all([
        shopActivity(shop),
        latestScans(shop.id),
        prisma.post.count({ where: { shopId: shop.id, status: "DRAFT" } }),
    ]);
    const listing = listingOf(shop);
    return {
        searches: [...scans].map(([term, [now, before]]) => ({
            term,
            top3: now.top3,
            places: now.size ** 2,
            average: now.average,
            change: change(now, before)?.text ?? null,
        })),
        rating: listing?.rating ?? null,
        reviews: listing ? listing.reviews : null,
        unanswered: activity.unansweredReviews,
        waiting: activity.waitingChats,
        drafts,
        next: growthPlan(shop, activity).tasks.filter((t) => !t.done).slice(0, 3).map((t) => t.title),
    };
}

export function shopFacts(shop: FullShop): ShopFacts {
    return {
        name: shop.name,
        category: shop.category,
        address: shop.address,
        city: shop.city,
        description: shop.description,
        products: shop.products
            .filter((p) => p.inStock)
            .slice(0, 25)
            .map((p) => ({ name: p.name, price: p.price ? `${price(p.price, shop.country)}${p.unit ? ` per ${p.unit}` : ""}` : null })),
    };
}

// ─── Autopilot ───

/** The product mentioned longest ago, so posts move through everything the shop sells. */
export function nextTopic(products: Pick<Product, "name" | "inStock">[], recentCaptions: string[]): string | null {
    const stock = products.filter((p) => p.inStock);
    if (stock.length === 0) return null;
    const lastSeen = (name: string) => {
        const i = recentCaptions.findIndex((c) => c.toLowerCase().includes(name.toLowerCase()));
        return i === -1 ? Infinity : i;
    };
    return [...stock].sort((a, b) => {
        const x = lastSeen(a.name);
        const y = lastSeen(b.name);
        return x === y ? 0 : y > x ? 1 : -1;
    })[0].name;
}

/** Posts are spread over the week: with 3 a week, one every two days or so. */
export const postIsDue = (perWeek: number, last: Date | null, now = new Date()) =>
    perWeek > 0 && (!last || now.getTime() - last.getTime() > (7 / perWeek) * 86_400_000 - 4 * 3_600_000);

export interface AutopilotStep {
    task: string;
    title: string;
    status: "completed" | "waiting" | "failed";
    details: string;
}

/**
 * One autopilot run for one shop: check rankings once a week, fetch new reviews, draft replies, write posts.
 * It publishes only what the owner switched on, and never answers an unhappy customer by itself.
 */
export async function runAutopilot(shopId: string): Promise<AutopilotStep[]> {
    const shop = await prisma.shop.findUniqueOrThrow({
        where: { id: shopId },
        include: {
            products: { orderBy: { sort: "asc" } },
            terms: { orderBy: { createdAt: "asc" } },
            location: { include: { platform: true } },
        },
    });
    const plan = PLANS[(await activePlan(shop.ownerId)).id];
    if (!plan.replies) throw new ApiError(402, "Autopilot starts with the Starter plan");

    // Claim the run, so a tap and the daily job cannot overlap.
    const claimed = await prisma.shop.updateMany({
        where: { id: shopId, OR: [{ lastAutopilotAt: null }, { lastAutopilotAt: { lt: new Date(Date.now() - 5 * 60_000) } }] },
        data: { lastAutopilotAt: new Date() },
    });
    if (claimed.count === 0) throw new ApiError(429, "Autopilot ran a moment ago. Please wait 5 minutes.");

    const steps: AutopilotStep[] = [];
    const add = (task: string, title: string, status: AutopilotStep["status"], details: string) =>
        steps.push({ task, title, status, details });
    const reason = (error: unknown) => {
        if (error instanceof ApiError) return error.message;
        console.error("[autopilot]", shopId, error);
        return "Something went wrong on our side";
    };
    const facts = shopFacts(shop);

    if (configured.ranks() && shop.googlePlaceId && shop.lat !== null) {
        const scans = await latestScans(shopId);
        for (const { text } of shop.terms.slice(0, plan.terms)) {
            const last = scans.get(text)?.[0];
            if (last && last.createdAt > daysAgo(6.5)) continue;
            try {
                const scan = await runScan(shop, text);
                const moved = change(scan, last);
                add("rank", `Checked “${text}”`, "completed", `In the top 3 at ${scan.top3} of ${scan.size ** 2} places. ${moved ? `${moved.text}.` : ""}`.trim());
            } catch (error) {
                add("rank", `Check “${text}”`, "failed", reason(error));
                if (error instanceof ApiError) break;
            }
        }
    }

    if (shop.location) {
        try {
            const { added, total } = await syncReviews(shopId);
            add("sync", "Checked Google reviews", "completed", added ? `${added} new, ${total} in total` : `Nothing new, ${total} in total`);
        } catch (error) {
            add("sync", "Check Google reviews", "failed", reason(error));
        }

        const open = await prisma.review.findMany({
            where: { locationId: shop.location.id, reply: null, replyDraft: null },
            orderBy: { reviewDate: "desc" },
            take: 10,
        });
        for (const review of open) {
            const title = `${review.rating}-star review from ${review.reviewer}`;
            try {
                const reply = await withCoins(shop.ownerId, COIN_COSTS.REPLY, "Autopilot: review reply", () =>
                    writeReply(facts, { rating: review.rating, text: review.content || "", reviewer: review.reviewer }),
                );
                await prisma.review.update({ where: { id: review.id }, data: { replyDraft: reply } });
                if (shop.autoReply && review.rating >= 4) {
                    await publishReply(review.id, reply, true);
                    add("reply", title, "completed", "Reply sent to Google");
                } else {
                    add("reply", title, "waiting", "Reply written. Please check it before it is sent");
                }
            } catch (error) {
                add("reply", title, "failed", reason(error));
                if (error instanceof ApiError && (error.status === 402 || error.status === 503)) break;
            }
        }
    }

    const recent = await prisma.post.findMany({ where: { shopId, status: { not: "FAILED" } }, orderBy: { createdAt: "desc" }, take: 30 });
    if (plan.social && postIsDue(shop.postsPerWeek, recent[0]?.createdAt ?? null)) {
        const topic = nextTopic(shop.products, recent.map((p) => p.caption));
        if (!topic) {
            add("post", "New post", "waiting", "Add products or services first, so there is something true to write about");
        } else {
            try {
                const written = await withCoins(shop.ownerId, COIN_COSTS.CAPTION, "Autopilot: post", () => writeCaption(facts, topic, shop.postLanguage));
                const photo = shop.products.find((p) => p.name === topic)?.photoUrl || shop.photoUrl;
                const platforms = await connectedPlatforms(shop);
                const usable = platforms.filter((p) => p !== "INSTAGRAM" || photo);
                const post = await prisma.post.create({
                    data: {
                        userId: shop.ownerId,
                        shopId,
                        mode: "AUTO",
                        status: "DRAFT",
                        caption: written.caption,
                        hashtags: written.hashtags,
                        prompt: topic,
                        imageUrl: photo,
                        platforms: usable,
                    },
                });
                if (shop.autoPost && usable.length > 0) {
                    const result = await publishPost(post.id);
                    if (result.posted.length > 0) add("post", `Post about ${topic}`, "completed", `Posted to ${names(result.posted)}`);
                    else add("post", `Post about ${topic}`, "failed", result.failed.map((f) => f.error).join(". "));
                } else {
                    add("post", `Post about ${topic}`, "waiting", "Written. Check it, then post or share it");
                }
            } catch (error) {
                add("post", `Post about ${topic}`, "failed", reason(error));
            }
        }
    }

    await prisma.agentLog.createMany({
        data: steps.map((s) => ({ userId: shop.ownerId, shopId, taskId: s.task, title: s.title, status: s.status, details: s.details })),
    });
    return steps;
}

const LABELS: Record<string, string> = { GOOGLE: "Google", FACEBOOK: "Facebook", INSTAGRAM: "Instagram" };
const names = (platforms: string[]) => platforms.map((p) => LABELS[p] || p).join(" and ");

export async function connectedPlatforms(shop: Pick<Shop, "ownerId" | "locationId"> & { location?: Location | null }): Promise<string[]> {
    const meta = await prisma.platform.findMany({
        where: { userId: shop.ownerId, type: { in: ["FACEBOOK", "INSTAGRAM"] } },
        select: { type: true },
        distinct: ["type"],
    });
    return [...(shop.locationId ? ["GOOGLE"] : []), ...meta.map((p) => p.type)];
}
