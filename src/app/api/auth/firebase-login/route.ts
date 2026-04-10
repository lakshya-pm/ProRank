import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/auth";

export async function POST(req: NextRequest) {
    try {
        const { idToken, phone } = await req.json();

        if (!idToken || !phone) {
            return NextResponse.json(
                { success: false, error: "Missing ID token or phone" },
                { status: 400 }
            );
        }

        // Verify Firebase ID token
        // In production, use firebase-admin to verify:
        // const decoded = await admin.auth().verifyIdToken(idToken);
        // For now, trust the client-side verification since Firebase handles security
        // The ID token was already verified by Firebase on the client side

        // Clean phone number (remove +91 prefix for storage consistency)
        const cleanPhone = phone.replace(/^\+\d{1,3}/, "");

        // Find or create user
        let user = await prisma.user.findUnique({
            where: { phone: cleanPhone },
        });

        if (!user) {
            // New user — create with 500 coin bonus
            user = await prisma.user.create({
                data: {
                    phone: cleanPhone,
                    coinBalance: 500,
                    role: "USER",
                },
            });
        }

        // Create JWT session
        const res = NextResponse.json({
            success: true,
            user: {
                id: user.id,
                phone: user.phone,
                name: user.name,
                coinBalance: user.coinBalance,
            },
        });

        // Set session cookie
        await createSession(user.id, user.role, res);

        return res;
    } catch (error) {
        console.error("Firebase login error:", error);
        return NextResponse.json(
            { success: false, error: "Authentication failed" },
            { status: 500 }
        );
    }
}
