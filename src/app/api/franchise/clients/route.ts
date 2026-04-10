import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";

// GET - List all clients managed by a franchisee
export async function GET(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
        }

        const user = await prisma.user.findUnique({
            where: { id: session.userId },
            select: { role: true },
        });

        if (user?.role !== "FRANCHISE" && user?.role !== "ADMIN") {
            return NextResponse.json({ success: false, error: "Franchise access required" }, { status: 403 });
        }

        const clients = await prisma.user.findMany({
            where: { managedById: session.userId },
            select: {
                id: true,
                name: true,
                phone: true,
                email: true,
                businessName: true,
                city: true,
                coinBalance: true,
                isActive: true,
                createdAt: true,
                _count: {
                    select: {
                        posts: true,
                        platforms: true,
                    },
                },
            },
            orderBy: { createdAt: "desc" },
        });

        return NextResponse.json({ success: true, clients });
    } catch (error) {
        console.error("List clients error:", error);
        return NextResponse.json({ success: false, error: "Failed to list clients" }, { status: 500 });
    }
}

// POST - Create a new client sub-account under the franchisee
export async function POST(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
        }

        const franchisee = await prisma.user.findUnique({
            where: { id: session.userId },
            select: { role: true, maxClients: true, _count: { select: { clients: true } } },
        });

        if (franchisee?.role !== "FRANCHISE" && franchisee?.role !== "ADMIN") {
            return NextResponse.json({ success: false, error: "Franchise access required" }, { status: 403 });
        }

        if ((franchisee._count?.clients || 0) >= (franchisee.maxClients || 25)) {
            return NextResponse.json({ success: false, error: `Client limit reached (${franchisee.maxClients})` }, { status: 400 });
        }

        const { name, phone, email, businessName, city } = await req.json();

        if (!phone) {
            return NextResponse.json({ success: false, error: "Phone number is required" }, { status: 400 });
        }

        // Check if phone already exists
        const existing = await prisma.user.findUnique({ where: { phone } });
        if (existing) {
            // Re-assign to this franchisee if unmanaged
            if (!existing.managedById) {
                await prisma.user.update({
                    where: { id: existing.id },
                    data: { managedById: session.userId, businessName, city },
                });
                return NextResponse.json({ success: true, client: existing, reassigned: true });
            }
            return NextResponse.json({ success: false, error: "This phone is already registered under another account" }, { status: 409 });
        }

        const client = await prisma.user.create({
            data: {
                phone,
                name: name || null,
                email: email || null,
                businessName: businessName || null,
                city: city || null,
                role: "USER",
                managedById: session.userId,
                coinBalance: 0,
            },
        });

        return NextResponse.json({ success: true, client });
    } catch (error) {
        console.error("Create client error:", error);
        return NextResponse.json({ success: false, error: "Failed to create client" }, { status: 500 });
    }
}

// DELETE - Remove a client from the franchisee's management
export async function DELETE(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
        }

        const { searchParams } = new URL(req.url);
        const clientId = searchParams.get("id");

        if (!clientId) {
            return NextResponse.json({ success: false, error: "Client ID required" }, { status: 400 });
        }

        // Verify the client belongs to this franchisee
        const client = await prisma.user.findFirst({
            where: { id: clientId, managedById: session.userId },
        });

        if (!client) {
            return NextResponse.json({ success: false, error: "Client not found" }, { status: 404 });
        }

        // Unlink (don't delete the user account)
        await prisma.user.update({
            where: { id: clientId },
            data: { managedById: null },
        });

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Remove client error:", error);
        return NextResponse.json({ success: false, error: "Failed to remove client" }, { status: 500 });
    }
}
