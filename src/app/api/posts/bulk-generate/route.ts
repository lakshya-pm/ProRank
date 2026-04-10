import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { generateCaption } from "@/lib/gemini";

// POST - Bulk generate localized posts across multiple locations
export async function POST(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
        }

        const { prompt, keywords = [], locations } = await req.json();

        if (!prompt) {
            return NextResponse.json({ success: false, error: "Prompt is required" }, { status: 400 });
        }

        if (!locations || !Array.isArray(locations) || locations.length === 0) {
            return NextResponse.json({ success: false, error: "At least one location is required" }, { status: 400 });
        }

        // Check coins (20 per location post)
        const costPerPost = 20;
        const totalCost = costPerPost * locations.length;

        const user = await prisma.user.findUnique({
            where: { id: session.userId },
            select: { coinBalance: true },
        });

        if ((user?.coinBalance || 0) < totalCost) {
            return NextResponse.json({
                success: false,
                error: `Insufficient coins. Need ${totalCost} coins for ${locations.length} posts.`,
            }, { status: 402 });
        }

        const results = [];

        for (const loc of locations) {
            try {
                // Localize the prompt with location-specific details
                const localizedPrompt = `${prompt} (Location: ${loc.name}, ${loc.city || loc.address || ""})`;

                const result = await generateCaption(localizedPrompt, keywords, loc.name);

                // Create draft post
                const post = await prisma.post.create({
                    data: {
                        userId: session.userId,
                        locationId: loc.id || null,
                        caption: result.caption,
                        platforms: ["GOOGLE"],
                        keywords,
                        hashtags: result.hashtags || [],
                        palette: [],
                        prompt: localizedPrompt,
                        status: "DRAFT",
                        mode: "AUTO",
                        coinsSpent: costPerPost,
                    },
                });

                results.push({
                    locationName: loc.name,
                    postId: post.id,
                    caption: result.caption,
                    status: "created",
                });
            } catch (err) {
                results.push({
                    locationName: loc.name,
                    status: "failed",
                    error: "AI generation failed for this location",
                });
            }
        }

        // Deduct total coins
        const successCount = results.filter((r) => r.status === "created").length;
        const actualCost = costPerPost * successCount;

        if (actualCost > 0) {
            await prisma.user.update({
                where: { id: session.userId },
                data: { coinBalance: { decrement: actualCost } },
            });

            await prisma.transaction.create({
                data: {
                    userId: session.userId,
                    type: "COIN_USE",
                    amount: 0,
                    coins: -actualCost,
                    description: `Bulk posts: ${successCount} locations`,
                },
            });
        }

        return NextResponse.json({
            success: true,
            total: locations.length,
            created: successCount,
            failed: results.filter((r) => r.status === "failed").length,
            results,
        });
    } catch (error) {
        console.error("Bulk generate error:", error);
        return NextResponse.json({ success: false, error: "Bulk generation failed" }, { status: 500 });
    }
}
