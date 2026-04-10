import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";

// GET - Fetch user settings
export async function GET(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
        }

        const user = await prisma.user.findUnique({
            where: { id: session.userId },
            select: {
                id: true,
                name: true,
                email: true,
                phone: true,
                avatarUrl: true,
                role: true,
                coinBalance: true,
                businessName: true,
                createdAt: true,
                platforms: {
                    select: {
                        id: true,
                        type: true,
                        accountName: true,
                        accountEmail: true,
                        isVerified: true,
                        connectedAt: true,
                    },
                },
                subscription: {
                    select: {
                        id: true,
                        cycle: true,
                        status: true,
                        startDate: true,
                        endDate: true,
                        postsUsed: true,
                    },
                },
            },
        });

        if (!user) {
            return NextResponse.json({ success: false, error: "User not found" }, { status: 404 });
        }

        return NextResponse.json({ success: true, user });
    } catch (error) {
        console.error("Settings error:", error);
        return NextResponse.json({ success: false, error: "Failed to fetch settings" }, { status: 500 });
    }
}

// PUT - Update user settings
export async function PUT(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
        }

        const { name, email, avatarUrl, businessName } = await req.json();

        const user = await prisma.user.update({
            where: { id: session.userId },
            data: {
                ...(name !== undefined && { name }),
                ...(email !== undefined && { email }),
                ...(avatarUrl !== undefined && { avatarUrl }),
                ...(businessName !== undefined && { businessName }),
            },
            select: {
                id: true,
                name: true,
                email: true,
                phone: true,
                avatarUrl: true,
            },
        });

        return NextResponse.json({ success: true, user });
    } catch (error) {
        console.error("Update settings error:", error);
        return NextResponse.json({ success: false, error: "Failed to update settings" }, { status: 500 });
    }
}
