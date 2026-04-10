import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { generateReviewReply } from "@/lib/gemini";

// POST - Auto-reply to unreplied reviews
export async function POST(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
        }

        // Find locations with auto-reply enabled
        const autoReplySettings = await prisma.autoReplySetting.findMany({
            where: {
                enabled: true,
                location: {
                    platform: { userId: session.userId },
                },
            },
            include: {
                location: {
                    include: {
                        reviews: {
                            where: { reply: null },
                            orderBy: { reviewDate: "desc" },
                            take: 10,
                        },
                        platform: true,
                    },
                },
            },
        });

        if (autoReplySettings.length === 0) {
            return NextResponse.json({
                success: true,
                message: "No locations with auto-reply enabled",
                repliesGenerated: 0,
            });
        }

        let repliesGenerated = 0;
        const results: Array<{ reviewId: string; reply: string; status: string }> = [];

        for (const setting of autoReplySettings) {
            const unrepliedReviews = setting.location.reviews;
            const businessName = setting.location.name;

            for (const review of unrepliedReviews) {
                try {
                    // Generate AI reply
                    const reply = await generateReviewReply(
                        review.content || "No specific comment",
                        review.rating,
                        businessName,
                        setting.tone
                    );

                    // Save reply to DB
                    await prisma.review.update({
                        where: { id: review.id },
                        data: {
                            reply,
                            repliedAt: new Date(),
                            isAutoReply: true,
                        },
                    });

                    // Push reply to Google via API if platform has valid token
                    if (setting.location.platform?.accessToken && review.externalId) {
                        try {
                            const { googleReplyToReview } = await import("@/lib/platforms");
                            await googleReplyToReview(
                                setting.location.platform.accessToken,
                                review.externalId,
                                reply
                            );
                        } catch (apiErr) {
                            console.error(`[Auto-Reply] Failed to push reply to Google for review ${review.id}:`, apiErr);
                        }
                    }

                    results.push({ reviewId: review.id, reply, status: "generated" });
                    repliesGenerated++;
                } catch (err) {
                    console.error(`Auto-reply failed for review ${review.id}:`, err);
                    results.push({ reviewId: review.id, reply: "", status: "failed" });
                }
            }
        }

        return NextResponse.json({
            success: true,
            repliesGenerated,
            results,
        });
    } catch (error) {
        console.error("Auto-reply error:", error);
        return NextResponse.json({ success: false, error: "Auto-reply failed" }, { status: 500 });
    }
}
