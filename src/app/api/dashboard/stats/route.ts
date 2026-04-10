import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";

// GET — Dashboard stats for the current user
export async function GET() {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
        }

        const [user, totalPosts, pendingReviews] = await Promise.all([
            prisma.user.findUnique({
                where: { id: session.userId },
                select: { coinBalance: true },
            }),
            prisma.post.count({ where: { userId: session.userId } }),
            // Count reviews that have no reply yet (simplified)
            0, // Placeholder — requires Google API
        ]);

        return NextResponse.json({
            success: true,
            totalPosts,
            pendingReviews,
            healthScore: null, // Run audit to get this
            coinBalance: user?.coinBalance || 0,
        });
    } catch (error: any) {
        console.error("Dashboard stats error:", error?.message || error);
        return NextResponse.json({ success: false, error: "Failed" }, { status: 500 });
    }
}
