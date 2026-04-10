import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { COIN_COSTS } from "@/lib/utils";

export async function POST(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
        }

        const { caption, platforms, hashtags, prompt, scheduledFor, status, imageUrl } = await req.json();

        if (!caption) {
            return NextResponse.json({ success: false, error: "Caption is required" }, { status: 400 });
        }

        // Check coin balance
        const user = await prisma.user.findUnique({
            where: { id: session.userId },
            select: { coinBalance: true },
        });

        const publishCost = COIN_COSTS.PUBLISH_POST;
        if ((user?.coinBalance || 0) < publishCost) {
            return NextResponse.json({ success: false, error: `Insufficient coins (${publishCost} required)` }, { status: 402 });
        }

        const post = await prisma.post.create({
            data: {
                userId: session.userId,
                caption,
                platforms: platforms || ["GOOGLE"],
                keywords: [],
                hashtags: hashtags || [],
                palette: [],
                prompt: prompt || null,
                imageUrl: imageUrl || null,
                scheduledFor: scheduledFor ? new Date(scheduledFor) : null,
                status: status || "DRAFT",
                mode: "AUTO",
                coinsSpent: publishCost,
            },
        });

        // Deduct coins + record transaction
        await prisma.user.update({
            where: { id: session.userId },
            data: { coinBalance: { decrement: publishCost } },
        });

        await prisma.transaction.create({
            data: {
                userId: session.userId,
                type: "COIN_USE",
                amount: 0,
                coins: -publishCost,
                description: `Published post: ${caption.substring(0, 50)}...`,
                refId: post.id,
            },
        });

        return NextResponse.json({ success: true, post });
    } catch (error) {
        console.error("Create post error:", error);
        return NextResponse.json({ success: false, error: "Failed to create post" }, { status: 500 });
    }
}

export async function GET(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
        }

        const { searchParams } = new URL(req.url);
        const status = searchParams.get("status");

        const posts = await prisma.post.findMany({
            where: {
                userId: session.userId,
                ...(status && status !== "ALL" ? { status: status as any } : {}),
            },
            orderBy: { createdAt: "desc" },
            take: 50,
        });

        return NextResponse.json({ success: true, posts });
    } catch (error) {
        console.error("Get posts error:", error);
        return NextResponse.json({ success: false, error: "Failed to fetch posts" }, { status: 500 });
    }
}
