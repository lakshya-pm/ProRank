import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { googleCreatePost } from "@/lib/platforms";

// CRON: Publish scheduled posts that are due.
// Schedule via Vercel CRON every 15 minutes.
// vercel.json crons: [{ "path": "/api/posts/publish-scheduled", "schedule": "0,15,30,45 * * * *" }]

export async function GET() {
    try {
        // Find all SCHEDULED posts whose scheduledFor is in the past
        const duePosts = await prisma.post.findMany({
            where: {
                status: "SCHEDULED",
                scheduledFor: {
                    lte: new Date(),
                },
            },
        });

        if (duePosts.length === 0) {
            return NextResponse.json({
                success: true,
                message: "No scheduled posts due",
                published: 0,
            });
        }

        let published = 0;
        let failed = 0;

        for (const post of duePosts) {
            try {
                // Fetch the location and platform for this post
                let platform = null;
                let location = null;

                if (post.locationId) {
                    location = await prisma.location.findUnique({
                        where: { id: post.locationId },
                        include: { platform: true },
                    });
                    platform = location?.platform;
                }

                if (!platform?.accessToken || !location?.externalId) {
                    await prisma.post.update({
                        where: { id: post.id },
                        data: { status: "FAILED", error: "No valid platform connection" },
                    });
                    failed++;
                    continue;
                }

                if (platform.type === "GOOGLE") {
                    const result = await googleCreatePost(
                        platform.accessToken,
                        location.externalId,
                        post.caption || "",
                        post.imageUrl || undefined
                    );

                    if (result.success) {
                        await prisma.post.update({
                            where: { id: post.id },
                            data: {
                                status: "POSTED",
                                externalIds: result.externalId ? { google: result.externalId } : undefined,
                                postedAt: new Date(),
                            },
                        });
                        published++;
                    } else {
                        await prisma.post.update({
                            where: { id: post.id },
                            data: { status: "FAILED", error: result.error || "Google post failed" },
                        });
                        failed++;
                    }
                }
            } catch (err) {
                console.error(`[Publish Scheduled] Failed for post ${post.id}:`, err);
                await prisma.post.update({
                    where: { id: post.id },
                    data: { status: "FAILED", error: "Unexpected error during publish" },
                });
                failed++;
            }
        }

        return NextResponse.json({
            success: true,
            message: `Published ${published}, failed ${failed}`,
            published,
            failed,
        });
    } catch (error) {
        console.error("[Publish Scheduled] CRON failed:", error);
        return NextResponse.json(
            { success: false, error: "Publish scheduled failed" },
            { status: 500 }
        );
    }
}
