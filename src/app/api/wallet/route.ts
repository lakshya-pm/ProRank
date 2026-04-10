import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";

// GET - Fetch wallet data (balance + transactions)
export async function GET(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
        }

        const user = await prisma.user.findUnique({
            where: { id: session.userId },
            select: { coinBalance: true },
        });

        const transactions = await prisma.transaction.findMany({
            where: { userId: session.userId },
            orderBy: { createdAt: "desc" },
            take: 50,
        });

        const totalEarned = transactions
            .filter((t) => t.coins > 0)
            .reduce((sum, t) => sum + t.coins, 0);
        const totalSpent = transactions
            .filter((t) => t.coins < 0)
            .reduce((sum, t) => sum + Math.abs(t.coins), 0);

        return NextResponse.json({
            success: true,
            balance: user?.coinBalance || 0,
            totalEarned,
            totalSpent,
            transactions: transactions.map((t) => ({
                id: t.id,
                type: t.type,
                description: t.description,
                coins: t.coins,
                date: t.createdAt,
            })),
        });
    } catch (error) {
        console.error("Wallet error:", error);
        return NextResponse.json({ success: false, error: "Failed to fetch wallet" }, { status: 500 });
    }
}
