import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getTextModel } from "@/lib/gemini";

export async function POST(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
        }

        const userId = session.userId;
        const { message } = await req.json();

        if (!message?.trim()) {
            return NextResponse.json({ success: false, error: "Message required" }, { status: 400 });
        }

        // Save user message
        await prisma.chatMessage.create({
            data: { userId, role: "user", content: message.trim() },
        });

        // Gather context for the AI
        const user = await prisma.user.findUnique({
            where: { id: userId },
            include: {
                platforms: true,
                growthRoadmap: true,
            },
        });

        // Get recent chat history (last 10 messages for context)
        const history = await prisma.chatMessage.findMany({
            where: { userId },
            orderBy: { createdAt: "desc" },
            take: 10,
        });
        const chatHistory = history.reverse().map((m) => `${m.role}: ${m.content}`).join("\n");

        // Get review and post stats
        let reviewStats = "No reviews data available";
        try {
            const reviews = await prisma.review.findMany({
                where: {
                    location: {
                        platform: { userId },
                    },
                },
                orderBy: { reviewDate: "desc" },
                take: 5,
            });
            const allReviewCount = await prisma.review.count({
                where: { location: { platform: { userId } } },
            });
            const unrepliedCount = await prisma.review.count({
                where: { location: { platform: { userId } }, reply: null },
            });
            reviewStats = `Total: ${allReviewCount}, Unreplied: ${unrepliedCount}. Recent: ${reviews.map((r: any) => `${r.rating}★ "${r.content?.slice(0, 50) || "no text"}"`).join("; ")}`;
        } catch {
            // Reviews not available yet
        }

        const totalPosts = await prisma.post.count({ where: { userId } });
        const roadmapProgress = user?.growthRoadmap?.progress ?? null;

        // Build the context string
        const businessContext = `
BUSINESS CONTEXT:
- Name: ${user?.businessName || user?.name || "Not set"}
- Connected platforms: ${user?.platforms.map((p) => p.type).join(", ") || "None"}
- Total posts: ${totalPosts}
- Reviews: ${reviewStats}
- Growth roadmap progress: ${roadmapProgress !== null ? `${roadmapProgress}%` : "Not generated yet"}

ProRank features the user can use:
- Create AI posts → /dashboard/posts?action=new
- Reply to reviews → /dashboard/reviews
- Set up Magic QR (collects reviews) → /dashboard/magic-qr
- GMB Health Audit → /dashboard/gmb-health
- Competitor Analysis → /dashboard/competitors
- Connect platforms → /dashboard/settings
- Generate roadmap → click "Generate Roadmap" button
`;

        const model = getTextModel();
        const result = await model.generateContent(`
You are ProRank's AI Growth Consultant — a friendly, knowledgeable expert on local business growth, Google Maps ranking, online reputation management, and social media marketing for small businesses in India.

Your personality:
- Warm, encouraging, and practical
- Give specific, actionable advice (not vague tips)
- When suggesting actions, mention the ProRank feature and its URL
- Be concise — 2-4 paragraphs max unless the user asks for detail
- Use emojis sparingly for warmth

${businessContext}

CONVERSATION HISTORY:
${chatHistory}

USER'S NEW MESSAGE: ${message}

INSTRUCTIONS:
- Answer the user's question using their real business data
- If they ask what to do, reference their roadmap or suggest specific ProRank features
- If they haven't connected platforms, guide them to do so first
- If they ask business strategy questions (menu items, pricing, etc.), give expert advice based on local market knowledge
- Include actionable links when relevant using this format: [Action Name](/dashboard/path)
- Keep responses focused and practical

When including action buttons, end your response with a JSON line like:
ACTION_BUTTONS: [{"label": "Do It Now", "href": "/dashboard/reviews"}]

If no action buttons are needed, don't include the ACTION_BUTTONS line.
`);

        const rawResponse = result.response.text();

        // Parse action buttons if present
        let content = rawResponse;
        let metadata: any = null;
        const actionMatch = rawResponse.match(/ACTION_BUTTONS:\s*(\[.*\])/);
        if (actionMatch) {
            try {
                metadata = { buttons: JSON.parse(actionMatch[1]) };
                content = rawResponse.replace(/ACTION_BUTTONS:\s*\[.*\]/, "").trim();
            } catch {
                // ignore parse errors for buttons
            }
        }

        // Save assistant message
        const assistantMsg = await prisma.chatMessage.create({
            data: { userId, role: "assistant", content, metadata },
        });

        return NextResponse.json({
            success: true,
            message: {
                id: assistantMsg.id,
                role: "assistant",
                content,
                metadata,
                createdAt: assistantMsg.createdAt,
            },
        });
    } catch (error: any) {
        console.error("[growth-chat] Error:", error?.message || error);
        return NextResponse.json(
            { success: false, error: error?.message || "Chat failed" },
            { status: 500 }
        );
    }
}

// GET — Fetch chat history
export async function GET() {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
        }

        const messages = await prisma.chatMessage.findMany({
            where: { userId: session.userId },
            orderBy: { createdAt: "asc" },
            take: 50,
        });

        return NextResponse.json({
            success: true,
            messages: messages.map((m) => ({
                id: m.id,
                role: m.role,
                content: m.content,
                metadata: m.metadata,
                createdAt: m.createdAt,
            })),
        });
    } catch (error: any) {
        console.error("[growth-chat] GET Error:", error?.message);
        return NextResponse.json({ success: false, error: "Failed to fetch messages" }, { status: 500 });
    }
}
