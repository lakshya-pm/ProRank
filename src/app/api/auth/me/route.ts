import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json(
                { success: false, error: "Not authenticated" },
                { status: 401 }
            );
        }

        const user = await prisma.user.findUnique({
            where: { id: session.userId },
            select: {
                id: true,
                phone: true,
                email: true,
                name: true,
                avatarUrl: true,
                role: true,
                coinBalance: true,
                createdAt: true,
                _count: {
                    select: {
                        platforms: true,
                        posts: true,
                    },
                },
            },
        });

        if (!user) {
            return NextResponse.json(
                { success: false, error: "User not found" },
                { status: 404 }
            );
        }

        return NextResponse.json({ success: true, user });
    } catch (error) {
        console.error("Get user error:", error);
        return NextResponse.json(
            { success: false, error: "Failed to fetch user" },
            { status: 500 }
        );
    }
}
