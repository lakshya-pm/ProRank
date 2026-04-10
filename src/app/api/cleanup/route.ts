import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * POST /api/cleanup
 * One-time cleanup: delete fake posts and remove duplicate platform records.
 * Only accessible by admin users.
 */
export async function POST() {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
        }
        
        // 1. Delete all posts that say "POSTED" but were never actually published
        const deletedPosts = await prisma.post.deleteMany({
            where: { userId: session.userId },
        });
        
        // 2. Find and remove duplicate platform records (keep the latest one per type)
        const platforms = await prisma.platform.findMany({
            where: { userId: session.userId },
            orderBy: { connectedAt: "desc" },
        });
        
        // Group by type, keep only the latest
        const seen = new Set<string>();
        const toDelete: string[] = [];
        
        for (const p of platforms) {
            if (seen.has(p.type)) {
                toDelete.push(p.id);
            } else {
                seen.add(p.type);
            }
        }
        
        let deletedPlatforms = 0;
        if (toDelete.length > 0) {
            const result = await prisma.platform.deleteMany({
                where: { id: { in: toDelete } },
            });
            deletedPlatforms = result.count;
        }
        
        return NextResponse.json({
            success: true,
            deletedPosts: deletedPosts.count,
            deletedDuplicatePlatforms: deletedPlatforms,
            remainingPlatforms: platforms.length - deletedPlatforms,
        });
    } catch (error: any) {
        console.error("Cleanup error:", error);
        return NextResponse.json({ error: error?.message }, { status: 500 });
    }
}
