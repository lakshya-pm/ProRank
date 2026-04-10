import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";
import crypto from "crypto";

// POST - Verify Razorpay payment and credit coins
export async function POST(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
        }

        const { orderId, paymentId, signature, coins } = await req.json();

        if (!orderId || !paymentId || !signature || !coins) {
            return NextResponse.json({ success: false, error: "Missing payment details" }, { status: 400 });
        }

        // Verify Razorpay signature (HMAC SHA256)
        const body = `${orderId}|${paymentId}`;
        const expectedSignature = crypto
            .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET!)
            .update(body)
            .digest("hex");

        if (expectedSignature !== signature) {
            return NextResponse.json({ success: false, error: "Invalid payment signature" }, { status: 400 });
        }

        // Credit coins to user
        const user = await prisma.user.update({
            where: { id: session.userId },
            data: {
                coinBalance: { increment: coins },
            },
        });

        // Record transaction
        await prisma.transaction.create({
            data: {
                userId: session.userId,
                type: "COIN_BUY",
                amount: 0,
                coins: coins,
                description: `Purchased ${coins} coins via Razorpay`,
                refId: paymentId,
            },
        });

        return NextResponse.json({
            success: true,
            newBalance: user.coinBalance,
        });
    } catch (error) {
        console.error("Verify payment error:", error);
        return NextResponse.json({ success: false, error: "Payment verification failed" }, { status: 500 });
    }
}
