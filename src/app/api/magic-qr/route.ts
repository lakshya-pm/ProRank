import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";

// GET - Fetch all Magic QR codes for the user
export async function GET(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
        }

        const qrCodes = await prisma.magicQr.findMany({
            where: {
                location: {
                    platform: {
                        userId: session.userId,
                    },
                },
            },
            include: {
                location: true,
                feedback: {
                    orderBy: { createdAt: "desc" },
                },
            },
            orderBy: { createdAt: "desc" },
        });

        const results = qrCodes.map((qr) => {
            const totalScans = qr.feedback.length;
            const avgRating = totalScans > 0
                ? qr.feedback.reduce((sum, f) => sum + f.rating, 0) / totalScans
                : 0;
            const positiveRedirects = qr.feedback.filter((f) => f.redirected).length;
            const privateFeedback = qr.feedback.filter((f) => !f.redirected).length;

            return {
                id: qr.id,
                shortCode: qr.shortCode,
                qrImage: qr.qrImage,
                locationName: qr.location.name,
                totalScans,
                avgRating: Math.round(avgRating * 10) / 10,
                positiveRedirects,
                privateFeedback,
                createdAt: qr.createdAt,
            };
        });

        return NextResponse.json({ success: true, qrCodes: results });
    } catch (error) {
        console.error("Fetch QR codes error:", error);
        return NextResponse.json({ success: false, error: "Failed to fetch QR codes" }, { status: 500 });
    }
}
