import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { generateReviewReply } from "@/lib/gemini";

export async function POST(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
        }

        const { reviewerName, rating, content } = await req.json();

        if (!content) {
            return NextResponse.json({ success: false, error: "Review content required" }, { status: 400 });
        }

        const reply = await generateReviewReply(
            reviewerName || "Customer",
            rating || 5,
            content,
            "professional"
        );

        return NextResponse.json({ success: true, reply });
    } catch (error) {
        console.error("Generate reply error:", error);
        return NextResponse.json({ success: false, error: "Reply generation failed" }, { status: 500 });
    }
}
