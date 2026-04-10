import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { isAdmin } from "@/lib/access";
import prisma from "@/lib/prisma";

// PATCH — Update application status
export async function PATCH(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session || !(await isAdmin(session.userId))) {
            return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
        }

        const { applicationId, status, notes } = await req.json();

        if (!applicationId || !status) {
            return NextResponse.json({ success: false, error: "applicationId and status required" }, { status: 400 });
        }

        const app = await prisma.franchiseApplication.update({
            where: { id: applicationId },
            data: { status, notes: notes || undefined },
        });

        // If approved, create user with FRANCHISE role
        if (status === "APPROVED") {
            const existing = await prisma.user.findUnique({ where: { phone: app.phone } });
            if (existing) {
                await prisma.user.update({
                    where: { id: existing.id },
                    data: { role: "FRANCHISE", businessName: app.name, city: app.city, coinBalance: { increment: 1000 } },
                });
            } else {
                await prisma.user.create({
                    data: {
                        phone: app.phone,
                        name: app.name,
                        email: app.email,
                        role: "FRANCHISE",
                        businessName: app.name,
                        city: app.city,
                        coinBalance: 1000,  // Welcome bonus for franchisees
                    },
                });
            }
        }

        return NextResponse.json({ success: true, application: app });
    } catch (error: any) {
        console.error("Application update error:", error?.message || error);
        return NextResponse.json({ success: false, error: "Failed to update" }, { status: 500 });
    }
}
