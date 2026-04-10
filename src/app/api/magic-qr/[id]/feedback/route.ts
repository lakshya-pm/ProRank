import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

// Submit feedback for a Magic QR scan
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const { rating, feedback, name, phone } = await req.json();

        if (!rating || rating < 1 || rating > 5) {
            return NextResponse.json({ success: false, error: "Rating 1-5 is required" }, { status: 400 });
        }

        // Find the QR code with its location (for Google Review URL)
        const magicQr = await prisma.magicQr.findUnique({
            where: { shortCode: id },
            include: { location: { select: { googleReviewUrl: true, name: true } } },
        });
        if (!magicQr) {
            return NextResponse.json({ success: false, error: "QR code not found" }, { status: 404 });
        }

        const shouldRedirect = rating >= 4;

        // Save feedback
        const qrFeedback = await prisma.qrFeedback.create({
            data: {
                qrId: magicQr.id,
                rating,
                feedback: feedback || null,
                name: name || null,
                phone: phone || null,
                redirected: shouldRedirect,
            },
        });

        return NextResponse.json({
            success: true,
            shouldRedirect,
            googleReviewUrl: shouldRedirect ? (magicQr.location?.googleReviewUrl || null) : null,
            businessName: magicQr.location?.name || null,
            feedbackId: qrFeedback.id,
        });
    } catch (error) {
        console.error("QR Feedback error:", error);
        return NextResponse.json({ success: false, error: "Failed to save feedback" }, { status: 500 });
    }
}

