import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";

// GET - Fetch user's reviews from the database
export async function GET(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
        }

        // Fetch reviews from locations the user has access to
        const reviews = await prisma.review.findMany({
            where: {
                location: {
                    platform: {
                        userId: session.userId,
                    },
                },
            },
            include: {
                location: {
                    select: { name: true },
                },
            },
            orderBy: { reviewDate: "desc" },
            take: 100,
        });

        // Aggregate stats
        const totalReviews = reviews.length;
        const avgRating = totalReviews > 0
            ? reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews
            : 0;
        const unreplied = reviews.filter((r) => !r.reply).length;
        const autoReplied = reviews.filter((r) => r.isAutoReply).length;

        return NextResponse.json({
            success: true,
            stats: {
                totalReviews,
                avgRating: Math.round(avgRating * 10) / 10,
                unreplied,
                autoReplied,
            },
            reviews: reviews.map((r) => ({
                id: r.id,
                reviewer: r.reviewer,
                reviewerImg: r.reviewerImg,
                rating: r.rating,
                content: r.content,
                reviewDate: r.reviewDate,
                reply: r.reply,
                repliedAt: r.repliedAt,
                isAutoReply: r.isAutoReply,
                locationName: r.location.name,
            })),
        });
    } catch (error) {
        console.error("Fetch reviews error:", error);
        return NextResponse.json({ success: false, error: "Failed to fetch reviews" }, { status: 500 });
    }
}
