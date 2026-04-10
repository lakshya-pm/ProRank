import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";

// POST - Transfer coins from franchisee wallet to client wallet
export async function POST(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
        }

        const franchisee = await prisma.user.findUnique({
            where: { id: session.userId },
            select: { role: true, coinBalance: true },
        });

        if (franchisee?.role !== "FRANCHISE" && franchisee?.role !== "ADMIN") {
            return NextResponse.json({ success: false, error: "Franchise access required" }, { status: 403 });
        }

        const { clientId, coins } = await req.json();

        if (!clientId || !coins || coins <= 0) {
            return NextResponse.json({ success: false, error: "Client ID and positive coin amount required" }, { status: 400 });
        }

        if ((franchisee.coinBalance || 0) < coins) {
            return NextResponse.json({ success: false, error: `Insufficient coins. You have ${franchisee.coinBalance}` }, { status: 402 });
        }

        // Verify client belongs to this franchisee
        const client = await prisma.user.findFirst({
            where: { id: clientId, managedById: session.userId },
            select: { id: true, name: true, businessName: true },
        });

        if (!client) {
            return NextResponse.json({ success: false, error: "Client not found in your franchise" }, { status: 404 });
        }

        // Atomic transfer: deduct from franchisee, credit to client, log both
        await prisma.$transaction([
            // Deduct from franchisee
            prisma.user.update({
                where: { id: session.userId },
                data: { coinBalance: { decrement: coins } },
            }),
            // Credit to client
            prisma.user.update({
                where: { id: clientId },
                data: { coinBalance: { increment: coins } },
            }),
            // Log franchisee side
            prisma.transaction.create({
                data: {
                    userId: session.userId,
                    type: "COIN_TRANSFER",
                    amount: 0,
                    coins: -coins,
                    description: `Transfer to ${client.businessName || client.name || "client"}`,
                    refId: clientId,
                },
            }),
            // Log client side
            prisma.transaction.create({
                data: {
                    userId: clientId,
                    type: "COIN_TRANSFER",
                    amount: 0,
                    coins: coins,
                    description: `Received from franchise`,
                    refId: session.userId,
                },
            }),
        ]);

        return NextResponse.json({ success: true, transferred: coins });
    } catch (error) {
        console.error("Transfer coins error:", error);
        return NextResponse.json({ success: false, error: "Failed to transfer coins" }, { status: 500 });
    }
}
