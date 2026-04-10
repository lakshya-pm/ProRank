import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { sendOtpEmail } from "@/lib/email";

// Email OTP — sends a verification code via Zoho SMTP

export async function POST(req: NextRequest) {
    try {
        const { email } = await req.json();

        if (!email || !email.includes("@")) {
            return NextResponse.json(
                { success: false, error: "Valid email address required" },
                { status: 400 }
            );
        }

        const cleanEmail = email.trim().toLowerCase();

        // Generate a random 4-digit OTP
        const otp = Math.floor(1000 + Math.random() * 9000).toString();

        // Store OTP in database with 10-minute expiry
        // We reuse the Otp model — store email in the `phone` field for simplicity
        await prisma.otp.create({
            data: {
                phone: cleanEmail, // reusing phone field for email
                code: otp,
                expiresAt: new Date(Date.now() + 10 * 60 * 1000),
            },
        });

        console.log(`[send-email-otp] OTP generated for ${cleanEmail}`);

        // Send OTP via email
        const result = await sendOtpEmail(cleanEmail, otp);

        if (!result.success) {
            console.warn("[send-email-otp] Email delivery failed:", result.error);
            return NextResponse.json(
                { success: false, error: "Failed to send email. Try again." },
                { status: 500 }
            );
        }

        return NextResponse.json({
            success: true,
            message: "OTP sent to your email",
        });
    } catch (error: any) {
        console.error("[send-email-otp] Error:", error?.message || error);
        return NextResponse.json(
            { success: false, error: "Internal server error" },
            { status: 500 }
        );
    }
}
