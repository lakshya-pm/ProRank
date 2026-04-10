import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import Razorpay from "razorpay";

// Lazy-initialize to avoid build-time crash when env vars are missing
let razorpay: Razorpay;
function getRazorpay() {
    if (!razorpay) {
        razorpay = new Razorpay({
            key_id: process.env.RAZORPAY_KEY_ID!,
            key_secret: process.env.RAZORPAY_KEY_SECRET!,
        });
    }
    return razorpay;
}

// Coin packs
const packs: Record<string, { coins: number; price: number }> = {
    starter: { coins: 500, price: 199 },
    value: { coins: 1500, price: 499 },
    pro: { coins: 5000, price: 1499 },
    mega: { coins: 15000, price: 3999 },
};

// POST - Create a Razorpay order for buying coins
export async function POST(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
        }

        const { pack } = await req.json();
        const selectedPack = packs[pack];
        if (!selectedPack) {
            return NextResponse.json({ success: false, error: "Invalid pack" }, { status: 400 });
        }

        // Create Razorpay order
        const order = await getRazorpay().orders.create({
            amount: selectedPack.price * 100, // Razorpay takes paise
            currency: "INR",
            receipt: `prorank_${session.userId.slice(-6)}_${Date.now()}`,
            notes: {
                userId: session.userId,
                pack,
                coins: String(selectedPack.coins),
            },
        });

        return NextResponse.json({
            success: true,
            orderId: order.id,
            amount: selectedPack.price,
            coins: selectedPack.coins,
            keyId: process.env.RAZORPAY_KEY_ID,
        });
    } catch (error) {
        console.error("Buy coins error:", error);
        return NextResponse.json({ success: false, error: "Failed to create order" }, { status: 500 });
    }
}
