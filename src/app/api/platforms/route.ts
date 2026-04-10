import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function DELETE(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
        }

        const { searchParams } = new URL(req.url);
        const platformId = searchParams.get("id");

        if (!platformId) {
            return NextResponse.json({ success: false, error: "Missing platform ID" }, { status: 400 });
        }

        // Verify ownership
        const platform = await prisma.platform.findFirst({
            where: { id: platformId, userId: session.userId },
        });

        if (!platform) {
            return NextResponse.json({ success: false, error: "Platform not found" }, { status: 404 });
        }

        // Delete all related locations first (cascade should handle this, but just in case)
        await prisma.platform.delete({
            where: { id: platformId },
        });

        return NextResponse.json({ success: true });
    } catch (error: any) {
        console.error("[Platforms DELETE] Error:", error?.message);
        return NextResponse.json({ success: false, error: error?.message }, { status: 500 });
    }
}
