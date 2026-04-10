import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { analyzeCompetitors } from "@/lib/gemini";
import { COIN_COSTS } from "@/lib/utils";

// POST - Run competitor analysis
export async function POST(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
        }

        const { businessName, category, location } = await req.json();

        if (!businessName || !category || !location) {
            return NextResponse.json({
                success: false,
                error: "Business name, category, and location are required",
            }, { status: 400 });
        }

        // Check coins (60 per analysis)
        const user = await prisma.user.findUnique({
            where: { id: session.userId },
            select: { coinBalance: true },
        });

        const analysisCost = COIN_COSTS.COMPETITOR_ANALYSIS;
        if ((user?.coinBalance || 0) < analysisCost) {
            return NextResponse.json({ success: false, error: "Insufficient coins (60 required)" }, { status: 402 });
        }

        const analysis = await analyzeCompetitors(businessName, category, location);

        // Deduct coins
        await prisma.user.update({
            where: { id: session.userId },
            data: { coinBalance: { decrement: analysisCost } },
        });

        await prisma.transaction.create({
            data: {
                userId: session.userId,
                type: "COIN_USE",
                amount: 0,
                coins: -analysisCost,
                description: `Competitor Analysis: ${businessName}`,
            },
        });

        return NextResponse.json({ success: true, analysis });
    } catch (error: any) {
        console.error("Competitor analysis error:", error?.message || error);
        return NextResponse.json({ success: false, error: error?.message || "Analysis failed" }, { status: 500 });
    }
}
