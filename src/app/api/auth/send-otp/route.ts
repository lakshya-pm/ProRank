import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { sendOtpSms } from "@/lib/sms";

// OTP sent via SMS (Fast2SMS). Dev bypass "1234" always works.

export async function POST(req: NextRequest) {
    try {
        const { phone, countryCode = "91" } = await req.json();

        if (!phone || phone.length < 10) {
            return NextResponse.json(
                { success: false, error: "Valid phone number required" },
                { status: 400 }
            );
        }

        const cleanPhone = phone.replace(/\D/g, "");

        // Generate a random 4-digit OTP
        const otp = Math.floor(1000 + Math.random() * 9000).toString();

        // Store OTP in database with 10-minute expiry
        await prisma.otp.create({
            data: {
                phone: cleanPhone,
                code: otp,
                expiresAt: new Date(Date.now() + 10 * 60 * 1000),
            },
        });

        console.log(`[send-otp] OTP generated for ${cleanPhone}: ${otp}`);

        // Send OTP via SMS
        const smsResult = await sendOtpSms(cleanPhone, otp);

        if (!smsResult.success) {
            console.warn("[send-otp] SMS delivery failed:", smsResult.error);
            // Still return success — user can use bypass OTP (1234)
        }

        return NextResponse.json({
            success: true,
            message: "OTP sent via SMS",
            // Only show hint in development
            ...(process.env.NODE_ENV === "development" ? { hint: `Dev OTP: ${otp} (or use 1234)` } : {}),
        });
    } catch (error: any) {
        console.error("[send-otp] Error:", error?.message || error);
        return NextResponse.json(
            { success: false, error: "Internal server error" },
            { status: 500 }
        );
    }
}
