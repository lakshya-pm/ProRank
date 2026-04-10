import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { generateCaption } from "@/lib/gemini";
import { COIN_COSTS } from "@/lib/utils";

export async function POST(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
        }

        const { prompt, platforms, keywords = [], businessName = "My Business" } = await req.json();

        if (!prompt) {
            return NextResponse.json({ success: false, error: "Prompt is required" }, { status: 400 });
        }

        // Check coin balance
        const cost = COIN_COSTS.GENERATE_CAPTION;
        const user = await prisma.user.findUnique({
            where: { id: session.userId },
            select: { coinBalance: true },
        });

        if ((user?.coinBalance || 0) < cost) {
            return NextResponse.json({
                success: false,
                error: `Insufficient coins. Need ${cost}, have ${user?.coinBalance || 0}`,
            }, { status: 402 });
        }

        const result = await generateCaption(prompt, keywords, businessName);

        // Deduct coins
        await prisma.user.update({
            where: { id: session.userId },
            data: { coinBalance: { decrement: cost } },
        });

        await prisma.transaction.create({
            data: {
                userId: session.userId,
                type: "COIN_USE",
                amount: 0,
                coins: -cost,
                description: `AI Caption: ${prompt.substring(0, 50)}`,
            },
        });

        return NextResponse.json({
            success: true,
            caption: result.caption,
            hashtags: result.hashtags,
            callToAction: result.callToAction,
        });
    } catch (error: any) {
        console.error("Generate post error:", error?.message || error);
        return NextResponse.json({ success: false, error: error?.message || "AI generation failed" }, { status: 500 });
    }
}
