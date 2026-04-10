import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";

// GET - Fetch user's posts from DB
export async function GET(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
        }

        const posts = await prisma.post.findMany({
            where: { userId: session.userId },
            orderBy: { createdAt: "desc" },
            take: 100,
        });

        return NextResponse.json({
            success: true,
            posts: posts.map((p) => ({
                id: p.id,
                caption: p.caption,
                imageUrl: p.imageUrl,
                platforms: p.platforms,
                status: p.status,
                prompt: p.prompt,
                hashtags: p.hashtags,
                scheduledFor: p.scheduledFor,
                postedAt: p.postedAt,
                createdAt: p.createdAt,
            })),
        });
    } catch (error) {
        console.error("Fetch posts error:", error);
        return NextResponse.json({ success: false, error: "Failed to fetch posts" }, { status: 500 });
    }
}

// DELETE - Delete a post by ID
export async function DELETE(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
        }

        const { searchParams } = new URL(req.url);
        const postId = searchParams.get("id");

        if (!postId) {
            return NextResponse.json({ success: false, error: "Post ID required" }, { status: 400 });
        }

        // Verify ownership
        const post = await prisma.post.findFirst({
            where: { id: postId, userId: session.userId },
        });

        if (!post) {
            return NextResponse.json({ success: false, error: "Post not found" }, { status: 404 });
        }

        await prisma.post.delete({ where: { id: postId } });

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Delete post error:", error);
        return NextResponse.json({ success: false, error: "Failed to delete post" }, { status: 500 });
    }
}
