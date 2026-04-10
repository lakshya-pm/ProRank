import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";

// Get stats for a Magic QR code
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
        }

        const { id } = await params;

        const magicQr = await prisma.magicQr.findUnique({
            where: { shortCode: id },
            include: {
                feedback: {
                    orderBy: { createdAt: "desc" },
                },
                location: true,
            },
        });

        if (!magicQr) {
            return NextResponse.json({ success: false, error: "QR not found" }, { status: 404 });
        }

        const totalScans = magicQr.feedback.length;
        const avgRating = totalScans > 0
            ? magicQr.feedback.reduce((sum, f) => sum + f.rating, 0) / totalScans
            : 0;
        const positiveRedirects = magicQr.feedback.filter((f) => f.redirected).length;
        const privateFeedback = magicQr.feedback.filter((f) => !f.redirected).length;

        return NextResponse.json({
            success: true,
            stats: {
                totalScans,
                avgRating: Math.round(avgRating * 10) / 10,
                positiveRedirects,
                privateFeedback,
                recentFeedback: magicQr.feedback.slice(0, 10),
            },
        });
    } catch (error) {
        console.error("QR Stats error:", error);
        return NextResponse.json({ success: false, error: "Failed to fetch stats" }, { status: 500 });
    }
}
