import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { createSession } from "@/lib/auth";

// Dev bypass OTP for testing
const DEV_BYPASS_OTP = process.env.DEV_BYPASS_OTP || "1234";

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { phone, email, countryCode = "91", otp } = body;

        // Need either phone or email
        const identifier = email ? email.trim().toLowerCase() : phone?.replace(/\D/g, "");
        const authMethod = email ? "email" : "phone";

        if (!identifier) {
            return NextResponse.json(
                { success: false, error: "Phone or email required" },
                { status: 400 }
            );
        }

        if (!otp) {
            return NextResponse.json(
                { success: false, error: "OTP is required" },
                { status: 400 }
            );
        }

        let otpVerified = false;

        // Check 1: Dev bypass OTP
        if (otp === DEV_BYPASS_OTP) {
            console.log(`[verify-otp] Dev bypass accepted for ${authMethod}:`, identifier);
            otpVerified = true;
        }

        // Check 2: Verify against DB-stored OTP
        // For email auth, OTP is stored with email in the `phone` field
        if (!otpVerified) {
            const storedOtp = await prisma.otp.findFirst({
                where: {
                    phone: identifier, // works for both phone and email
                    code: otp,
                    used: false,
                    expiresAt: { gt: new Date() },
                },
                orderBy: { createdAt: "desc" },
            });

            if (storedOtp) {
                await prisma.otp.update({
                    where: { id: storedOtp.id },
                    data: { used: true },
                });
                console.log(`[verify-otp] DB OTP verified for ${authMethod}:`, identifier);
                otpVerified = true;
            }
        }

        if (!otpVerified) {
            return NextResponse.json(
                { success: false, error: "Invalid OTP. Please try again." },
                { status: 401 }
            );
        }

        // OTP verified — find or create user
        let user;

        if (authMethod === "email") {
            // Find by email, or find by phone if they have one, or create new
            user = await prisma.user.findFirst({
                where: { email: identifier },
            });

            if (!user) {
                user = await prisma.user.create({
                    data: {
                        phone: `email_${Date.now()}`, // placeholder, users update later
                        email: identifier,
                        coinBalance: 500,
                        role: "USER",
                    },
                });
                console.log("[verify-otp] Created new user via email:", user.id);
            }
        } else {
            // Phone-based login (existing flow)
            user = await prisma.user.findUnique({
                where: { phone: identifier },
            });

            if (!user) {
                user = await prisma.user.create({
                    data: {
                        phone: identifier,
                        coinBalance: 500,
                        role: "USER",
                    },
                });
                console.log("[verify-otp] Created new user via phone:", user.id);
            }
        }

        // Create JWT session
        const res = NextResponse.json({
            success: true,
            user: {
                id: user.id,
                phone: user.phone,
                email: user.email,
                name: user.name,
                coinBalance: user.coinBalance,
            },
        });

        await createSession(user.id, user.role, res);
        console.log("[verify-otp] Session created for:", user.id);
        return res;
    } catch (error: any) {
        console.error("[verify-otp] Error:", error?.message || error);
        return NextResponse.json(
            { success: false, error: "Authentication failed: " + (error?.message || "Unknown error") },
            { status: 500 }
        );
    }
}
