import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { googleFetchReviews } from "@/lib/platforms";

// CRON: Sync reviews from Google for all connected platforms.
// Schedule this with Vercel CRON every 6 hours.
// vercel.json crons: [{ "path": "/api/reviews/sync", "schedule": "0 0,6,12,18 * * *" }]

export async function GET() {
    try {
        const platforms = await prisma.platform.findMany({
            where: {
                type: "GOOGLE",
                accessToken: { not: "" },
            },
            include: {
                locations: true,
            },
        });

        let totalSynced = 0;
        let totalNew = 0;

        for (const platform of platforms) {
            if (!platform.accessToken) continue;

            for (const location of platform.locations) {
                if (!location.externalId) continue;

                try {
                    const result = await googleFetchReviews(
                        platform.accessToken,
                        location.externalId
                    );

                    if (!result.success || !result.reviews.length) continue;

                    for (const review of result.reviews) {
                        const existing = await prisma.review.findUnique({
                            where: { externalId: review.externalId },
                        });

                        if (!existing) {
                            await prisma.review.create({
                                data: {
                                    locationId: location.id,
                                    externalId: review.externalId,
                                    reviewer: review.reviewer,
                                    reviewerImg: review.reviewerImg,
                                    rating: review.rating,
                                    content: review.content,
                                    reviewDate: new Date(review.reviewDate),
                                    reply: review.reply,
                                    repliedAt: review.repliedAt ? new Date(review.repliedAt) : null,
                                },
                            });
                            totalNew++;
                        }
                        totalSynced++;
                    }
                } catch (err) {
                    console.error(`[Review Sync] Failed for location ${location.id}:`, err);
                }
            }
        }

        return NextResponse.json({
            success: true,
            message: `Synced ${totalSynced} reviews, ${totalNew} new`,
            totalSynced,
            totalNew,
        });
    } catch (error) {
        console.error("[Review Sync] CRON failed:", error);
        return NextResponse.json(
            { success: false, error: "Review sync failed" },
            { status: 500 }
        );
    }
}
