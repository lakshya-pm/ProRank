import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { COIN_COSTS } from "@/lib/utils";

// POST - Generate AI image for a post (using Gemini native image generation)
export async function POST(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
        }

        const { prompt, caption, businessName = "My Business", style = "professional" } = await req.json();

        if (!prompt && !caption) {
            return NextResponse.json({ success: false, error: "Prompt or caption required" }, { status: 400 });
        }

        // Check coin balance
        const user = await prisma.user.findUnique({
            where: { id: session.userId },
            select: { coinBalance: true },
        });

        const imageCost = COIN_COSTS.GENERATE_IMAGE;
        if ((user?.coinBalance || 0) < imageCost) {
            return NextResponse.json({ success: false, error: `Insufficient coins (${imageCost} required)` }, { status: 402 });
        }

        // Build the image generation prompt
        const imagePrompt = `Create a professional, eye-catching social media post image for a business called "${businessName}".
Context: ${prompt || caption}
Style: ${style}
Requirements:
- High quality, vibrant colors
- Suitable for Instagram/Facebook/Google Business Profile
- Modern design with clean typography
- Do NOT include any text/words in the image
- Professional product photography or lifestyle imagery style
- 1:1 aspect ratio`;

        // Use Gemini 2.0 Flash for image generation
        const { GoogleGenerativeAI } = await import("@google/generative-ai");
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
        const model = genAI.getGenerativeModel({
            model: "gemini-2.5-flash-image",
        });

        const result = await model.generateContent({
            contents: [{ role: "user", parts: [{ text: imagePrompt }] }],
            generationConfig: {
                responseModalities: ["TEXT", "IMAGE"] as any,
            } as any,
        });

        // Extract image from response
        const response = result.response;
        let imageData: string | null = null;

        for (const candidate of response.candidates || []) {
            for (const part of candidate.content?.parts || []) {
                if ((part as any).inlineData) {
                    const inline = (part as any).inlineData;
                    imageData = `data:${inline.mimeType};base64,${inline.data}`;
                    break;
                }
            }
        }

        if (!imageData) {
            return NextResponse.json({
                success: false,
                error: "AI could not generate an image. Try a different prompt.",
            }, { status: 422 });
        }

        // Deduct coins + record transaction
        await prisma.user.update({
            where: { id: session.userId },
            data: { coinBalance: { decrement: imageCost } },
        });

        await prisma.transaction.create({
            data: {
                userId: session.userId,
                type: "COIN_USE",
                amount: 0,
                coins: -imageCost,
                description: `AI Image: ${(prompt || caption).substring(0, 50)}...`,
            },
        });

        return NextResponse.json({
            success: true,
            imageUrl: imageData,
            coinsUsed: imageCost,
        });
    } catch (error: any) {
        console.error("Generate image error:", error);

        // Distinguish API errors
        if (error?.message?.includes("429")) {
            return NextResponse.json({
                success: false,
                error: "AI rate limit reached. Please try again in a minute.",
            }, { status: 429 });
        }

        return NextResponse.json({ success: false, error: "AI image generation failed" }, { status: 500 });
    }
}
