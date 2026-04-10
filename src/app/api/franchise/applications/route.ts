import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { notifyFranchiseApplication } from "@/lib/email";

// POST - Submit a franchise application (public)
export async function POST(req: NextRequest) {
    try {
        const { name, phone, email, city, experience, investment } = await req.json();

        if (!name || !phone || !city) {
            return NextResponse.json({ success: false, error: "Name, phone, and city are required" }, { status: 400 });
        }

        const app = await prisma.franchiseApplication.create({
            data: { name, phone, email, city, experience, investment },
        });

        // Send email notification (fire-and-forget — don't block response)
        notifyFranchiseApplication({ name, phone, email, city, experience, investment }).catch(
            (err) => console.error("[Franchise] Email notification failed:", err)
        );

        return NextResponse.json({ success: true, id: app.id });
    } catch (error) {
        console.error("Franchise application error:", error);
        return NextResponse.json({ success: false, error: "Failed to submit application" }, { status: 500 });
    }
}

// GET - List franchise applications (admin only)
export async function GET(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
        }

        const user = await prisma.user.findUnique({ where: { id: session.userId }, select: { role: true } });
        if (user?.role !== "ADMIN") {
            return NextResponse.json({ success: false, error: "Admin access required" }, { status: 403 });
        }

        const apps = await prisma.franchiseApplication.findMany({
            orderBy: { createdAt: "desc" },
        });

        return NextResponse.json({ success: true, applications: apps });
    } catch (error) {
        console.error("List applications error:", error);
        return NextResponse.json({ success: false, error: "Failed to list applications" }, { status: 500 });
    }
}
