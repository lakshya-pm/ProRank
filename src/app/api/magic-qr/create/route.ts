import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";
import QRCode from "qrcode";
import crypto from "crypto";

export async function POST(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
        }

        const { locationName, googleReviewUrl, colors = ["#2563eb", "#10b981"] } = await req.json();

        if (!locationName) {
            return NextResponse.json({ success: false, error: "Location name is required" }, { status: 400 });
        }

        // Generate short code
        const shortCode = crypto.randomBytes(4).toString("hex");

        // Build the review landing page URL
        const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
        const reviewUrl = `${baseUrl}/r/${shortCode}`;

        // Generate QR code as data URL
        const qrDataUrl = await QRCode.toDataURL(reviewUrl, {
            width: 512,
            margin: 2,
            color: {
                dark: colors[0] || "#2563eb",
                light: "#ffffff",
            },
            errorCorrectionLevel: "H",
        });

        // Create MagicQr record
        // Note: We use a placeholder locationId since locations aren't wired yet
        const magicQr = await prisma.magicQr.create({
            data: {
                shortCode,
                qrImage: qrDataUrl,
                colors,
                location: {
                    connectOrCreate: {
                        where: {
                            platformId_externalId: {
                                platformId: "standalone",
                                externalId: shortCode,
                            },
                        },
                        create: {
                            externalId: shortCode,
                            name: locationName,
                            address: "",
                            platform: {
                                connectOrCreate: {
                                    where: {
                                        userId_type_extAccountId: {
                                            userId: session.userId,
                                            type: "GOOGLE",
                                            extAccountId: "standalone",
                                        },
                                    },
                                    create: {
                                        userId: session.userId,
                                        type: "GOOGLE",
                                        accessToken: "",
                                        extAccountId: "standalone",
                                        accountName: "Standalone",
                                    },
                                },
                            },
                        },
                    },
                },
            },
        });

        return NextResponse.json({
            success: true,
            qr: {
                id: magicQr.id,
                shortCode: magicQr.shortCode,
                qrImage: magicQr.qrImage,
                reviewUrl,
            },
        });
    } catch (error) {
        console.error("Create Magic QR error:", error);
        return NextResponse.json({ success: false, error: "Failed to create QR code" }, { status: 500 });
    }
}
