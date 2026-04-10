import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { isAdmin } from "@/lib/access";
import prisma from "@/lib/prisma";

export async function GET() {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
        }

        if (!(await isAdmin(session.userId))) {
            return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
        }

        const [
            totalUsers,
            totalFranchises,
            totalPosts,
            totalTransactions,
            pendingApplications,
            totalCoinsInCirculation,
            recentTransactions,
        ] = await Promise.all([
            prisma.user.count(),
            prisma.user.count({ where: { role: { in: ["FRANCHISE", "MASTER_FRANCHISE"] } } }),
            prisma.post.count(),
            prisma.transaction.count(),
            prisma.franchiseApplication.count({ where: { status: "PENDING" } }),
            prisma.user.aggregate({ _sum: { coinBalance: true } }),
            prisma.transaction.findMany({
                orderBy: { createdAt: "desc" },
                take: 20,
                include: { user: { select: { name: true, phone: true, role: true } } },
            }),
        ]);

        const franchises = await prisma.user.findMany({
            where: { role: { in: ["FRANCHISE", "MASTER_FRANCHISE"] } },
            select: {
                id: true, name: true, phone: true, email: true, role: true,
                coinBalance: true, city: true, isActive: true, createdAt: true,
                _count: { select: { clients: true } },
            },
            orderBy: { createdAt: "desc" },
        });

        const applications = await prisma.franchiseApplication.findMany({
            orderBy: { createdAt: "desc" },
            take: 50,
        });

        return NextResponse.json({
            success: true,
            stats: {
                totalUsers,
                totalFranchises,
                totalPosts,
                totalTransactions,
                pendingApplications,
                totalCoinsInCirculation: totalCoinsInCirculation._sum.coinBalance || 0,
            },
            franchises,
            applications,
            recentTransactions: recentTransactions.map((t) => ({
                id: t.id,
                userName: t.user.name || t.user.phone,
                userRole: t.user.role,
                type: t.type,
                amount: t.amount,
                coins: t.coins,
                description: t.description,
                createdAt: t.createdAt,
            })),
        });
    } catch (error: any) {
        console.error("Admin stats error:", error?.message || error);
        return NextResponse.json({ success: false, error: "Failed to fetch admin data" }, { status: 500 });
    }
}
