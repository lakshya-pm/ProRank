import prisma from "./prisma";
import { ApiError } from "./http";
import { configured } from "./env";
import { answerQuestion, writeCaption } from "./ai";
import { withCoins } from "./billing";
import { COIN_COSTS } from "./plans";
import { publishPost } from "./publish";
import { cellsOf, latestScans, rivalsOf } from "./scans";
import { change } from "./ranking";
import { connectedPlatforms, growthPlan, shopActivity, shopFacts } from "./growth";
import { daysAgo } from "./utils";

export type Intent = "HELP" | "RANK" | "REVIEWS" | "MESSAGES" | "TODO" | "COINS" | "WRITE" | "PUBLISH" | "ASK";

/** Common requests are recognised without AI, so they are instant, free and always work. */
export function readIntent(text: string): { intent: Intent; topic?: string } {
    const t = text.trim().toLowerCase();
    if (/^(hi+|hello|hey|help|menu|start|namaste|नमस्ते|मदद|madad)[\s!.?]*$/.test(t)) return { intent: "HELP" };
    if (/^(post it|publish( it)?|send it|share it|haan post karo|post karo|पोस्ट करो)[\s!.]*$/.test(t)) return { intent: "PUBLISH" };
    const write = t.match(/^(?:please )?(?:write|create|make|generate|likho|banao)\s+(?:a |an |me a )?(?:new )?(?:post|caption)\s*(?:about|for|on|:)?\s*(.+)$/);
    if (write) return { intent: "WRITE", topic: text.trim().slice(-write[1].length) };
    if (/\b(coins?|balance|wallet)\b/.test(t)) return { intent: "COINS" };
    if (/\breviews?\b/.test(t)) return { intent: "REVIEWS" };
    if (/\b(messages?|chats?|waiting|enquir(y|ies)|inquir(y|ies)|leads?)\b/.test(t)) return { intent: "MESSAGES" };
    if (/\b(rank(ing|s)?|position|google maps|maps|stats?|report|competitors?|rivals?)\b/.test(t)) return { intent: "RANK" };
    if (/\b(to-?do|what next|what should i do|plan|kya karu)\b/.test(t)) return { intent: "TODO" };
    return { intent: "ASK" };
}

const HELP = `Here is what you can ask me:
• rank: where you show up on Google Maps
• messages: WhatsApp chats waiting for you
• reviews: your latest Google reviews
• what should I do: your next steps
• write a post about new almonds
• post it: publish the post I just wrote
• coins: your balance`;

/** Answers one message about one shop. The dashboard chat and WhatsApp both use this. */
export async function assistant(shopId: string, text: string): Promise<string> {
    const shop = await prisma.shop.findUniqueOrThrow({
        where: { id: shopId },
        include: { products: { orderBy: { sort: "asc" } }, owner: { select: { coinBalance: true } } },
    });
    const { intent, topic } = readIntent(text);

    switch (intent) {
        case "HELP":
            return HELP;
        case "COINS":
            return `You have ${shop.owner.coinBalance} coins. A post costs ${COIN_COSTS.CAPTION} and a review reply costs ${COIN_COSTS.REPLY}.`;
        case "RANK": {
            const scans = [...(await latestScans(shopId))];
            if (scans.length === 0) return "No rank check yet. Open Ranking in your dashboard and choose a search.";
            return scans
                .slice(0, 5)
                .map(([term, [now, before]]) => {
                    const moved = change(now, before);
                    const above = rivalsOf(now).find((r) => r.above > 0);
                    return `• “${term}”: in the top 3 at ${now.top3} of ${cellsOf(now).length} places, average position ${now.average}.${moved ? ` ${moved.text}.` : ""}${above ? ` Most often above you: ${above.name}.` : ""}`;
                })
                .join("\n");
        }
        case "MESSAGES": {
            const chats = await prisma.conversation.findMany({ where: { shopId, needsOwner: true }, orderBy: { customerAt: "desc" }, take: 5 });
            if (chats.length === 0) return "No customer is waiting for you.";
            return chats.map((c) => `• ${c.name || `+${c.customer}`}: ${c.reason || "waiting"}`).join("\n");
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
            if (next.length === 0) return "Everything is done for now.";
            return `${score === null ? "" : `Your Google listing scores ${score}/100. `}Next:\n${next.map((t) => `• ${t.title}`).join("\n")}`;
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
            const activity = await shopActivity(shop);
            const plan = growthPlan(shop, activity);
            const scans = [...(await latestScans(shopId))].slice(0, 5);
            return withCoins(shop.ownerId, COIN_COSTS.REPLY, "Question to the assistant", () =>
                answerQuestion(
                    {
                        ...shopFacts(shop),
                        googleListingScore: plan.score,
                        rankChecks: scans.map(([term, [now, before]]) => ({
                            search: term,
                            inTop3At: `${now.top3} of ${cellsOf(now).length} places`,
                            averagePosition: now.average,
                            change: change(now, before)?.text,
                            strongestRivals: rivalsOf(now).slice(0, 3).map((r) => ({ name: r.name, rating: r.rating, reviews: r.reviews })),
                        })),
                        stillToDo: plan.tasks.filter((t) => !t.done).map((t) => t.title),
                    },
                    text.slice(0, 500),
                ),
            );
        }
    }
    throw new ApiError(400, "I did not understand that");
}
