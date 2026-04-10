import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";

// GET - Fetch all keywords
export async function GET(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
        }

        const keywords = await prisma.keyword.findMany({
            where: { userId: session.userId },
            orderBy: { savedAt: "desc" },
        });

        return NextResponse.json({ success: true, keywords });
    } catch (error) {
        console.error("Fetch keywords error:", error);
        return NextResponse.json({ success: false, error: "Failed to fetch keywords" }, { status: 500 });
    }
}

// POST - Add a keyword
export async function POST(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
        }

        const { keyword } = await req.json();
        if (!keyword?.trim()) {
            return NextResponse.json({ success: false, error: "Keyword is required" }, { status: 400 });
        }

        // Check for duplicate
        const existing = await prisma.keyword.findUnique({
            where: {
                userId_keyword: {
                    userId: session.userId,
                    keyword: keyword.trim().toLowerCase(),
                },
            },
        });

        if (existing) {
            return NextResponse.json({ success: false, error: "Keyword already exists" }, { status: 409 });
        }

        const newKeyword = await prisma.keyword.create({
            data: {
                userId: session.userId,
                keyword: keyword.trim().toLowerCase(),
            },
        });

        return NextResponse.json({ success: true, keyword: newKeyword });
    } catch (error) {
        console.error("Add keyword error:", error);
        return NextResponse.json({ success: false, error: "Failed to add keyword" }, { status: 500 });
    }
}

// DELETE - Remove a keyword
export async function DELETE(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
        }

        const { searchParams } = new URL(req.url);
        const id = searchParams.get("id");
        if (!id) {
            return NextResponse.json({ success: false, error: "Keyword ID is required" }, { status: 400 });
        }

        await prisma.keyword.deleteMany({
            where: { id, userId: session.userId },
        });

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Delete keyword error:", error);
        return NextResponse.json({ success: false, error: "Failed to delete keyword" }, { status: 500 });
    }
}
