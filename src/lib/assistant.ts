import prisma from "./prisma";
import { ApiError } from "./http";
import { configured } from "./env";
import { answerQuestion, writeCaption } from "./ai";
import { withCoins } from "./billing";
import { COIN_COSTS } from "./plans";
import { publishPost } from "./publish";
import { eventTotals } from "./shops";
import { connectedPlatforms, growthPlan, shopActivity, shopFacts } from "./growth";
import { daysAgo } from "./utils";

export type Intent = "HELP" | "STATS" | "REVIEWS" | "MESSAGES" | "TODO" | "COINS" | "WRITE" | "PUBLISH" | "ASK";

/** Common requests are recognised without AI, so they are instant, free and always work. */
export function readIntent(text: string): { intent: Intent; topic?: string } {
    const t = text.trim().toLowerCase();
    if (/^(hi+|hello|hey|help|menu|start|namaste|नमस्ते|मदद|madad)[\s!.?]*$/.test(t)) return { intent: "HELP" };
    if (/^(post it|publish( it)?|send it|share it|haan post karo|post karo|पोस्ट करो)[\s!.]*$/.test(t)) return { intent: "PUBLISH" };
    const write = t.match(/^(?:please )?(?:write|create|make|generate|likho|banao)\s+(?:a |an |me a )?(?:new )?(?:post|caption)\s*(?:about|for|on|:)?\s*(.+)$/);
    if (write) return { intent: "WRITE", topic: text.trim().slice(-write[1].length) };
    if (/\b(coins?|balance|wallet)\b/.test(t)) return { intent: "COINS" };
    if (/\breviews?\b/.test(t)) return { intent: "REVIEWS" };
    if (/\b(messages?|enquir(y|ies)|inquir(y|ies)|leads?)\b/.test(t)) return { intent: "MESSAGES" };
    if (/\b(stats?|views?|numbers|visitors?|report|how many (?:people|customers)|kitne log)\b/.test(t)) return { intent: "STATS" };
    if (/\b(to-?do|what next|what should i do|plan|kya karu)\b/.test(t)) return { intent: "TODO" };
    return { intent: "ASK" };
}

const HELP = `Here is what you can ask me:
• stats: how many people saw your shop this month
• messages: new messages from buyers
• reviews: your latest Google reviews
• what should I do: your next steps
• write a post about new almonds
• post it: publish the post I just wrote
• coins: your balance`;

/** Answers one message about one shop. The dashboard chat and WhatsApp both use this. */
export async function assistant(shopId: string, text: string): Promise<string> {
    const shop = await prisma.shop.findUniqueOrThrow({
        where: { id: shopId },
        include: { market: true, products: { orderBy: { sort: "asc" } }, owner: { select: { coinBalance: true } } },
    });
    const { intent, topic } = readIntent(text);

    switch (intent) {
        case "HELP":
            return HELP;
        case "COINS":
            return `You have ${shop.owner.coinBalance} coins. A post costs ${COIN_COSTS.CAPTION} and a review reply costs ${COIN_COSTS.REPLY}.`;
        case "STATS": {
            const { current: c } = await eventTotals(shopId, 30);
            return `Last 30 days at ${shop.name}:
• ${c.PAGE_VIEW} page views
• ${c.WHATSAPP_TAP} WhatsApp taps, ${c.CALL_TAP} call taps, ${c.DIRECTIONS_TAP} directions taps
• ${c.QR_SCAN} QR scans, ${c.REVIEW_TAP} went to your Google review page`;
        }
        case "MESSAGES": {
            const messages = await prisma.shopMessage.findMany({ where: { shopId, readAt: null }, orderBy: { createdAt: "desc" }, take: 5 });
            if (messages.length === 0) return "No new messages.";
            return messages
                .map((m) => `• ${m.name || "Someone"}${m.phone ? ` (${m.phone})` : ""}: ${m.message.slice(0, 200)}`)
                .join("\n");
        }
        case "REVIEWS": {
            if (!shop.locationId) return "Connect Google in your dashboard to see your reviews here.";
            const reviews = await prisma.review.findMany({ where: { locationId: shop.locationId }, orderBy: { reviewDate: "desc" }, take: 5 });
            if (reviews.length === 0) return "No Google reviews yet.";
            return reviews
                .map((r) => `• ${r.rating}★ ${r.reviewer}: ${(r.content || "no comment").slice(0, 120)} (${r.reply ? "answered" : "not answered"})`)
                .join("\n");
        }
        case "TODO": {
            const { score, tasks } = growthPlan(shop, await shopActivity(shop));
            const next = tasks.filter((t) => !t.done).slice(0, 3);
            if (next.length === 0) return "Everything is done. Your profile score is 100.";
            return `Your profile score is ${score}/100. Next:\n${next.map((t) => `• ${t.title}`).join("\n")}`;
        }
        case "WRITE": {
            const written = await withCoins(shop.ownerId, COIN_COSTS.CAPTION, "Post written by the assistant", () =>
                writeCaption(shopFacts(shop), topic!.slice(0, 300), shop.postLanguage),
            );
            const platforms = await connectedPlatforms(shop);
            await prisma.post.create({
                data: {
                    userId: shop.ownerId,
                    shopId,
                    mode: "AUTO",
                    status: "DRAFT",
                    caption: written.caption,
                    hashtags: written.hashtags,
                    prompt: topic,
                    imageUrl: shop.photoUrl,
                    platforms: platforms.filter((p) => p !== "INSTAGRAM" || shop.photoUrl),
                },
            });
            const next = platforms.length ? "Say “post it” to publish it." : "It is saved in your posts, ready to share.";
            return `${written.caption}\n\n${next}`;
        }
        case "PUBLISH": {
            const draft = await prisma.post.findFirst({
                where: { shopId, status: "DRAFT", createdAt: { gte: daysAgo(1) } },
                orderBy: { createdAt: "desc" },
            });
            if (!draft) return "There is no new draft to post. Try “write a post about…” first.";
            if (draft.platforms.length === 0) return "Google, Facebook and Instagram are not connected yet. You can share the draft from your posts page.";
            const result = await publishPost(draft.id);
            const lines = [];
            if (result.posted.length) lines.push(`Posted to ${result.posted.map((p) => p[0] + p.slice(1).toLowerCase()).join(", ")}.`);
            lines.push(...result.failed.map((f) => `${f.error}.`));
            return lines.join("\n");
        }
        case "ASK": {
            if (!configured.ai()) return `I did not understand that.\n\n${HELP}`;
            const totals = await eventTotals(shopId, 30);
            const plan = growthPlan(shop, await shopActivity(shop));
            return withCoins(shop.ownerId, COIN_COSTS.REPLY, "Question to the assistant", () =>
                answerQuestion(
                    {
                        ...shopFacts(shop),
                        last30Days: totals.current,
                        previous30Days: totals.previous,
                        profileScore: plan.score,
                        stillToDo: plan.tasks.filter((t) => !t.done).map((t) => t.title),
                    },
                    text.slice(0, 500),
                ),
            );
        }
    }
    throw new ApiError(400, "I did not understand that");
}
