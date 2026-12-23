import type { Location, Market, Product, Shop } from "@prisma/client";
import prisma from "./prisma";
import { ApiError } from "./http";
import { COIN_COSTS, PLANS } from "./plans";
import { activePlan, withCoins } from "./billing";
import { writeCaption, writeReply, type ShopFacts } from "./ai";
import { publishPost } from "./publish";
import { publishReply, syncReviews } from "./reviews";
import { reviewLink } from "./shops";
import { daysAgo, paise } from "./utils";
import type { Hours } from "./categories";
import type { Place } from "./places";

type FullShop = Shop & { market: Market; products: Product[] };

// ─── What to do next ───

export interface Task {
    id: string;
    title: string;
    why: string;
    /** Part of the profile score. Weekly habits have none. */
    points: number;
    done: boolean;
    href: string;
}

export interface Activity {
    postsLastWeek: number;
    unansweredReviews: number;
    unreadMessages: number;
    /** From Google Maps, when the shop is linked and lookups are set up. */
    place?: Place | null;
}

/**
 * The shop's to-do list and score. Every item is checked against saved data.
 * Things we cannot see are left out of the score instead of being guessed.
 */
export function growthPlan(shop: FullShop, activity: Activity): { score: number; tasks: Task[] } {
    const edit = `/dashboard/shop`;
    const items = `/dashboard/products`;
    const hours = (shop.hours || {}) as Hours;
    const withPhotos = shop.products.filter((p) => p.photoUrl).length;
    const tasks: Task[] = [
        {
            id: "whatsapp",
            title: "Add your WhatsApp number",
            why: "Buyers message you straight from your page.",
            points: 15,
            done: !!shop.whatsapp,
            href: edit,
        },
        {
            id: "address",
            title: "Add your shop number and lane",
            why: "People can find you inside the market.",
            points: 10,
            done: !!shop.shopNumber && !!(shop.lane || shop.landmark),
            href: edit,
        },
        {
            id: "photo",
            title: "Add a photo of your shop front",
            why: "Buyers recognise the shop when they arrive.",
            points: 10,
            done: !!shop.photoUrl,
            href: edit,
        },
        {
            id: "products",
            title: "List at least 5 products",
            why: "Market search finds you by what you sell.",
            points: 15,
            done: shop.products.length >= 5,
            href: items,
        },
        {
            id: "product-photos",
            title: "Add photos to at least 3 products",
            why: "Buyers can see what they are asking for.",
            points: 10,
            done: withPhotos >= 3,
            href: items,
        },
        {
            id: "hours",
            title: "Set your opening hours",
            why: "Your page then shows whether you are open now.",
            points: 10,
            done: Object.keys(hours).length > 0,
            href: edit,
        },
        {
            id: "description",
            title: "Describe your shop in two or three lines",
            why: "It tells new buyers and Google what you are known for.",
            points: 10,
            done: (shop.description || "").length >= 60,
            href: edit,
        },
        {
            id: "google",
            title: "Link your Google listing",
            why: "Your QR poster can then open your Google review page.",
            points: 20,
            done: !!reviewLink(shop),
            href: "/dashboard/google",
        },
    ];

    if (activity.place) {
        const p = activity.place;
        tasks.push(
            {
                id: "google-phone",
                title: "Add a phone number to your Google listing",
                why: "Your Google Maps listing has none right now.",
                points: 10,
                done: !!p.hasPhone,
                href: "https://business.google.com",
            },
            {
                id: "google-hours",
                title: "Add opening hours to your Google listing",
                why: "Your Google Maps listing has none right now.",
                points: 10,
                done: !!p.hasHours,
                href: "https://business.google.com",
            },
            {
                id: "google-reviews",
                title: "Reach 10 Google reviews",
                why: `You have ${p.reviews}. Put the QR poster at your counter and ask every customer.`,
                points: 15,
                done: p.reviews >= 10,
                href: "/dashboard/poster",
            },
        );
    }

    const total = tasks.reduce((sum, t) => sum + t.points, 0);
    const earned = tasks.filter((t) => t.done).reduce((sum, t) => sum + t.points, 0);

    tasks.push(
        {
            id: "messages",
            title: `Answer ${activity.unreadMessages} new message${activity.unreadMessages === 1 ? "" : "s"}`,
            why: "Buyers often ask more than one shop.",
            points: 0,
            done: activity.unreadMessages === 0,
            href: "/dashboard/messages",
        },
        {
            id: "replies",
            title: `Reply to ${activity.unansweredReviews} Google review${activity.unansweredReviews === 1 ? "" : "s"}`,
            why: "Everyone who looks you up can read your reply.",
            points: 0,
            done: activity.unansweredReviews === 0,
            href: "/dashboard/reviews",
        },
        {
            id: "post",
            title: "Share one post this week",
            why: "It shows regular customers what is new.",
            points: 0,
            done: activity.postsLastWeek > 0,
            href: "/dashboard/posts",
        },
    );

    // Urgent weekly work first, then the setup steps worth the most.
    const urgent = (t: Task) => (t.points === 0 && !t.done ? 1 : 0);
    tasks.sort((a, b) => Number(a.done) - Number(b.done) || urgent(b) - urgent(a) || b.points - a.points);
    return { score: Math.round((earned / total) * 100), tasks };
}

export async function shopActivity(shop: Pick<Shop, "id" | "locationId">): Promise<Activity> {
    const [postsLastWeek, unansweredReviews, unreadMessages] = await Promise.all([
        prisma.post.count({ where: { shopId: shop.id, createdAt: { gte: daysAgo(7) }, status: { not: "FAILED" } } }),
        shop.locationId ? prisma.review.count({ where: { locationId: shop.locationId, reply: null } }) : 0,
        prisma.shopMessage.count({ where: { shopId: shop.id, readAt: null } }),
    ]);
    return { postsLastWeek, unansweredReviews, unreadMessages };
}

export function shopFacts(shop: FullShop): ShopFacts {
    return {
        name: shop.name,
        category: shop.category,
        market: shop.market.name,
        city: shop.market.city,
        description: shop.description,
        sellsAs: shop.sellsAs.toLowerCase(),
        products: shop.products
            .filter((p) => p.inStock)
            .slice(0, 25)
            .map((p) => ({ name: p.name, price: p.price ? `${paise(p.price)}${p.unit ? ` per ${p.unit}` : ""}` : null })),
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

export interface AutopilotStep {
    task: string;
    title: string;
    status: "completed" | "waiting" | "failed";
    details: string;
}

/**
 * One autopilot run for one shop: fetch new reviews, draft replies, write this week's post.
 * It publishes only what the owner switched on, and never answers an unhappy customer by itself.
 */
export async function runAutopilot(shopId: string): Promise<AutopilotStep[]> {
    const shop = await prisma.shop.findUniqueOrThrow({
        where: { id: shopId },
        include: { market: true, products: { orderBy: { sort: "asc" } }, location: { include: { platform: true } } },
    });
    const plan = await activePlan(shop.ownerId);
    if (!PLANS[plan.id].autopilot) throw new ApiError(402, "Autopilot is part of the Shop plan");

    // Claim the run, so a tap and the daily job cannot overlap.
    const claimed = await prisma.shop.updateMany({
        where: { id: shopId, OR: [{ lastAutopilotAt: null }, { lastAutopilotAt: { lt: new Date(Date.now() - 5 * 60_000) } }] },
        data: { lastAutopilotAt: new Date() },
    });
    if (claimed.count === 0) throw new ApiError(429, "Autopilot ran a moment ago. Please wait 5 minutes.");

    const steps: AutopilotStep[] = [];
    const add = (task: string, title: string, status: AutopilotStep["status"], details: string) =>
        steps.push({ task, title, status, details });
    const reason = (error: unknown) => (error instanceof ApiError ? error.message : "Something went wrong on our side");
    const facts = shopFacts(shop);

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
            take: 5,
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

    const recent = await prisma.post.findMany({ where: { shopId }, orderBy: { createdAt: "desc" }, take: 30 });
    if (recent.some((p) => p.createdAt > daysAgo(7) && p.status !== "FAILED")) {
        add("post", "This week's post", "completed", "Already written this week");
    } else {
        const topic = nextTopic(shop.products, recent.map((p) => p.caption));
        if (!topic) {
            add("post", "This week's post", "waiting", "Add products first, so there is something true to write about");
        } else {
            try {
                const written = await withCoins(shop.ownerId, COIN_COSTS.CAPTION, "Autopilot: weekly post", () =>
                    writeCaption(facts, `${topic}, available at the shop`, shop.postLanguage),
                );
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
                    add("post", `Post about ${topic}`, "waiting", "Written. Check it, then share or post it");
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
