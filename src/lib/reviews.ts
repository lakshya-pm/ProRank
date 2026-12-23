import prisma from "./prisma";
import { ApiError } from "./http";
import { fetchReviews, googleToken, locationPath, sendReviewReply } from "./google";

/** Brings a shop's Google reviews up to date, including replies written outside ProRank. */
export async function syncReviews(shopId: string): Promise<{ added: number; total: number }> {
    const shop = await prisma.shop.findUniqueOrThrow({
        where: { id: shopId },
        include: { location: { include: { platform: true } } },
    });
    if (!shop.location) throw new ApiError(409, "Connect Google to see your reviews here");
    const token = await googleToken(shop.location.platform);
    if (!token) throw new ApiError(409, "Please connect Google again");

    let reviews;
    try {
        reviews = await fetchReviews(token, locationPath(shop.location.platform, shop.location.externalId));
    } catch (error) {
        console.error("[reviews]", error);
        throw new ApiError(502, "Google did not send the reviews. Please try again later.");
    }
    let added = 0;
    for (const { externalId, ...review } of reviews) {
        const existing = await prisma.review.findUnique({ where: { externalId }, select: { id: true } });
        if (!existing) added++;
        await prisma.review.upsert({
            where: { externalId },
            create: { externalId, locationId: shop.location.id, ...review },
            update: { rating: review.rating, content: review.content, reply: review.reply, repliedAt: review.repliedAt, syncedAt: new Date() },
        });
    }
    return { added, total: reviews.length };
}

/** Sends a reply to Google. It is saved as a reply only after Google accepts it. */
export async function publishReply(reviewId: string, reply: string, automatic = false) {
    const review = await prisma.review.findUniqueOrThrow({
        where: { id: reviewId },
        include: { location: { include: { platform: true } } },
    });
    const token = await googleToken(review.location.platform);
    if (!token) throw new ApiError(409, "Please connect Google again");
    const result = await sendReviewReply(token, review.externalId, reply);
    if (!result.ok) throw new ApiError(502, result.error);
    await prisma.review.update({
        where: { id: reviewId },
        data: { reply, repliedAt: new Date(), replyDraft: null, isAutoReply: automatic },
    });
}
