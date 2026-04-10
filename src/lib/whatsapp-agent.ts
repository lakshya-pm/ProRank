/**
 * WhatsApp AI Agent — Gemini-powered intent classifier + action router
 * Classifies user messages into intents and routes to internal ProRank APIs
 */

import { getTextModel } from "@/lib/gemini";
import prisma from "@/lib/prisma";

// ═══════ INTENT TYPES ═══════
export type Intent =
    | "POST_GENERATE"
    | "REVIEWS_LIST"
    | "REVIEW_REPLY"
    | "GMB_AUDIT"
    | "COMPETITOR_ANALYSIS"
    | "QR_STATS"
    | "WALLET_CHECK"
    | "STATS"
    | "HELP"
    | "UNKNOWN";

interface ClassifiedIntent {
    intent: Intent;
    params: Record<string, string>;
    confidence: number;
}

// ═══════ INTENT CLASSIFICATION ═══════
export async function classifyIntent(message: string): Promise<ClassifiedIntent> {
    const model = getTextModel();

    const result = await model.generateContent(`
You are ProRank's WhatsApp AI assistant. Classify the user's message into one of these intents:

INTENTS:
- POST_GENERATE: User wants to create/write a social media post. Extract "topic" param.
- REVIEWS_LIST: User wants to see their reviews or review summary.
- REVIEW_REPLY: User wants to reply to a specific review. Extract "filter" param (e.g., "1-star", "latest").
- GMB_AUDIT: User wants a Google Business Profile health check/audit.
- COMPETITOR_ANALYSIS: User wants competitive analysis. Extract "category" and "location" if mentioned.
- QR_STATS: User wants to see QR code scan stats or feedback.
- WALLET_CHECK: User wants to check coin balance or transactions.
- STATS: User wants general dashboard stats (posts count, review count, rating).
- HELP: User is asking what the bot can do, needs help, or saying hello.
- UNKNOWN: Cannot classify the message.

USER MESSAGE: "${message}"

Return ONLY valid JSON (no markdown):
{
  "intent": "<INTENT_NAME>",
  "params": { "<key>": "<value>" },
  "confidence": <0.0 to 1.0>
}
    `);

    try {
        const text = result.response.text().replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
        const parsed = JSON.parse(text);
        return {
            intent: parsed.intent || "UNKNOWN",
            params: parsed.params || {},
            confidence: parsed.confidence || 0.5,
        };
    } catch {
        return { intent: "UNKNOWN", params: {}, confidence: 0 };
    }
}

// ═══════ INTENT PROCESSOR ═══════
export async function processIntent(
    userId: string,
    intent: Intent,
    params: Record<string, string>
): Promise<string> {
    switch (intent) {
        case "HELP":
            return `👋 *Welcome to ProRank AI!*

Here's what I can do for you:

📝 *Create Post* — "Write a post about our weekend offer"
⭐ *View Reviews* — "Show my latest reviews"
💬 *Reply to Review* — "Reply to the 1-star review"
🏥 *GMB Audit* — "Run a health check on my profile"
🔍 *Competitors* — "Analyze my competitors"
📊 *Dashboard Stats* — "Show my stats"
💰 *Wallet* — "Check my balance"
📱 *QR Stats* — "Show QR scan data"

Just type naturally — I'll understand! 🚀`;

        case "STATS":
            return await handleStats(userId);

        case "WALLET_CHECK":
            return await handleWallet(userId);

        case "REVIEWS_LIST":
            return await handleReviews(userId);

        case "QR_STATS":
            return await handleQrStats(userId);

        case "POST_GENERATE":
            return await handlePostGenerate(userId, params.topic || "general update");

        case "GMB_AUDIT":
            return await handleGmbAudit(userId);

        case "REVIEW_REPLY":
            return await handleReviewReply(userId, params.filter);

        case "COMPETITOR_ANALYSIS":
            return await handleCompetitorAnalysis(userId, params.category, params.location);

        case "UNKNOWN":
        default:
            return `🤔 I didn't quite get that. Try asking me things like:\n\n• "Show my reviews"\n• "Create a post about Diwali sale"\n• "Check my wallet balance"\n• "Run a GMB health check"\n\nOr type *help* to see everything I can do!`;
    }
}

// ═══════ HANDLER FUNCTIONS ═══════

async function handleStats(userId: string): Promise<string> {
    const [postCount, reviewCount, locationCount, user] = await Promise.all([
        prisma.post.count({ where: { userId } }),
        prisma.review.count({
            where: { location: { platform: { userId } } },
        }),
        prisma.location.count({
            where: { platform: { userId } },
        }),
        prisma.user.findUnique({ where: { id: userId }, select: { coinBalance: true, businessName: true } }),
    ]);

    const avgRating = await prisma.review.aggregate({
        where: { location: { platform: { userId } } },
        _avg: { rating: true },
    });

    return `📊 *${user?.businessName || "Your"} Dashboard*

📝 Total Posts: *${postCount}*
⭐ Total Reviews: *${reviewCount}*
📍 Locations: *${locationCount}*
⭐ Avg Rating: *${avgRating._avg.rating?.toFixed(1) || "N/A"}*
💰 Coins: *${user?.coinBalance || 0}*`;
}

async function handleWallet(userId: string): Promise<string> {
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { coinBalance: true },
    });

    const recentTxns = await prisma.transaction.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: 5,
    });

    let msg = `💰 *Wallet Balance: ${user?.coinBalance || 0} coins*\n`;

    if (recentTxns.length > 0) {
        msg += "\n📋 *Recent Transactions:*\n";
        for (const txn of recentTxns) {
            const sign = txn.type === "COIN_BUY" || txn.type === "COIN_TRANSFER" ? "+" : "-";
            msg += `${sign}${txn.coins} — ${txn.description}\n`;
        }
    }

    return msg;
}

async function handleReviews(userId: string): Promise<string> {
    const reviews = await prisma.review.findMany({
        where: { location: { platform: { userId } } },
        orderBy: { reviewDate: "desc" },
        take: 5,
        include: { location: { select: { name: true } } },
    });

    if (reviews.length === 0) {
        return "📭 No reviews found yet. Connect your Google Business Profile to start syncing reviews!";
    }

    let msg = `⭐ *Latest ${reviews.length} Reviews:*\n`;
    for (const r of reviews) {
        const stars = "⭐".repeat(r.rating);
        msg += `\n${stars} by *${r.reviewer}*`;
        if (r.content) msg += `\n"${r.content.slice(0, 100)}${r.content.length > 100 ? "..." : ""}"`;
        msg += `\n${r.reply ? "✅ Replied" : "❌ No reply"}\n`;
    }

    return msg;
}

async function handleQrStats(userId: string): Promise<string> {
    const qrs = await prisma.magicQr.findMany({
        where: { location: { platform: { userId } } },
        include: {
            feedback: true,
            location: { select: { name: true } },
        },
    });

    if (qrs.length === 0) {
        return "📱 No Magic QR codes found. Create one from your dashboard!";
    }

    let msg = `📱 *QR Code Stats:*\n`;
    for (const qr of qrs) {
        const totalScans = qr.feedback.length;
        const avgRating = totalScans > 0
            ? (qr.feedback.reduce((sum, f) => sum + f.rating, 0) / totalScans).toFixed(1)
            : "N/A";
        msg += `\n📍 ${qr.location.name}\n   Scans: *${totalScans}* | Avg: *${avgRating}⭐*\n`;
    }

    return msg;
}

async function handlePostGenerate(userId: string, topic: string): Promise<string> {
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { businessName: true },
    });

    const model = getTextModel();
    const result = await model.generateContent(`
        Write a short, punchy Google Business Profile post for "${user?.businessName || "our business"}" about: ${topic}.
        Keep it under 200 characters. Include 1-2 emojis. Make it engaging.
        Return ONLY the post text, nothing else.
    `);

    const caption = result.response.text().trim();

    return `📝 *Here's your post:*\n\n${caption}\n\n_Reply "post it" to publish, or "change it" for a new version._`;
}

async function handleGmbAudit(userId: string): Promise<string> {
    const location = await prisma.location.findFirst({
        where: { platform: { userId } },
        include: {
            reviews: true,
            posts: { where: { userId }, orderBy: { createdAt: "desc" }, take: 5 },
            platform: { select: { accountName: true } },
        },
    });

    if (!location) {
        return "📍 No location connected. Connect your Google Business Profile from the dashboard first!";
    }

    const totalReviews = location.reviews.length;
    const avgRating = totalReviews > 0
        ? (location.reviews.reduce((s, r) => s + r.rating, 0) / totalReviews).toFixed(1)
        : "0";
    const unreplied = location.reviews.filter(r => !r.reply).length;

    return `🏥 *GMB Health Check: ${location.name}*

📍 Address: ${location.address}
⭐ Rating: *${avgRating}* (${totalReviews} reviews)
❌ Unreplied: *${unreplied}* reviews
📝 Recent posts: *${location.posts.length}*
✅ Verified: ${location.isVerified ? "Yes" : "No"}

${unreplied > 0 ? `⚠️ You have *${unreplied}* unreplied reviews. Reply quickly to boost your ranking!` : "✅ All reviews replied to!"}
${location.posts.length < 3 ? "⚠️ Post more frequently! Aim for 3+ posts per week." : "✅ Good posting frequency!"}`;
}

async function handleReviewReply(userId: string, filter?: string): Promise<string> {
    const unreplied = await prisma.review.findFirst({
        where: {
            location: { platform: { userId } },
            reply: null,
            ...(filter?.includes("1") ? { rating: 1 } :
                filter?.includes("2") ? { rating: 2 } :
                filter?.includes("3") ? { rating: 3 } : {}),
        },
        orderBy: { reviewDate: "desc" },
        include: { location: { select: { name: true } } },
    });

    if (!unreplied) {
        return "✅ No unreplied reviews found! You're all caught up.";
    }

    const stars = "⭐".repeat(unreplied.rating);
    const model = getTextModel();
    const result = await model.generateContent(`
        Write a professional, personalized reply to this ${unreplied.rating}-star review:
        "${unreplied.content || "No text"}"
        By: ${unreplied.reviewer}
        Business: ${unreplied.location.name}
        Keep under 150 words. Be warm and genuine. Sign off as "The ${unreplied.location.name} Team".
        Return ONLY the reply text.
    `);

    const reply = result.response.text().trim();

    return `${stars} *Review by ${unreplied.reviewer}:*\n"${unreplied.content || "No text"}"\n\n💬 *Suggested Reply:*\n${reply}\n\n_Reply "send it" to post this reply, or "change it" for a new version._`;
}

async function handleCompetitorAnalysis(userId: string, category?: string, location?: string): Promise<string> {
    const loc = await prisma.location.findFirst({
        where: { platform: { userId } },
        select: { name: true, address: true, categories: true },
    });

    const bizCategory = category || loc?.categories?.[0] || "local business";
    const bizLocation = location || loc?.address || "your area";

    const model = getTextModel();
    const result = await model.generateContent(`
        Give 5 quick competitive tips for a "${bizCategory}" business in "${bizLocation}".
        Be specific and actionable. Include numbers.
        Format as a numbered list. Keep each tip under 2 lines.
        Return ONLY the tips text.
    `);

    return `🔍 *Competitor Analysis for ${bizCategory}*\n📍 ${bizLocation}\n\n${result.response.text().trim()}`;
}
