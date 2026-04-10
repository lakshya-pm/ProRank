import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";

// GET - Fetch all assets for a user
export async function GET(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
        }

        const { searchParams } = new URL(req.url);
        const type = searchParams.get("type");

        const assets = await prisma.asset.findMany({
            where: {
                userId: session.userId,
                ...(type ? { type: type as any } : {}),
            },
            orderBy: { createdAt: "desc" },
        });

        return NextResponse.json({ success: true, assets });
    } catch (error) {
        console.error("Fetch assets error:", error);
        return NextResponse.json({ success: false, error: "Failed to fetch assets" }, { status: 500 });
    }
}

// POST - Upload an asset (save metadata — actual file upload handled separately)
export async function POST(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
        }

        const { type, name, url } = await req.json();

        if (!type || !url) {
            return NextResponse.json({ success: false, error: "Type and URL are required" }, { status: 400 });
        }

        const validTypes = ["CHARACTER", "PRODUCT", "UNIFORM", "BACKGROUND", "LOGO"];
        if (!validTypes.includes(type)) {
            return NextResponse.json({ success: false, error: "Invalid asset type" }, { status: 400 });
        }

        const asset = await prisma.asset.create({
            data: {
                userId: session.userId,
                type,
                name: name || null,
                url,
            },
        });

        return NextResponse.json({ success: true, asset });
    } catch (error) {
        console.error("Upload asset error:", error);
        return NextResponse.json({ success: false, error: "Failed to save asset" }, { status: 500 });
    }
}

// DELETE - Remove an asset
export async function DELETE(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
        }

        const { id } = await req.json();
        if (!id) {
            return NextResponse.json({ success: false, error: "Asset ID is required" }, { status: 400 });
        }

        await prisma.asset.deleteMany({
            where: { id, userId: session.userId },
        });

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Delete asset error:", error);
        return NextResponse.json({ success: false, error: "Failed to delete asset" }, { status: 500 });
    }
}
