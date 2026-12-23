import { z } from "zod";
import prisma from "@/lib/prisma";
import { ApiError, route } from "@/lib/http";
import { indianMobile } from "@/lib/utils";

/** Approving an application lets that phone number add businesses for their owners. */
export const PATCH = route(
    { access: "admin", body: z.object({ status: z.enum(["CONTACTED", "APPROVED", "REJECTED"]) }) },
    async ({ params, body }) => {
        const application = await prisma.franchiseApplication.update({ where: { id: params.id }, data: { status: body.status } });
        if (body.status !== "APPROVED") return;
        const phone = indianMobile(application.phone);
        if (!phone) throw new ApiError(400, "This application has no valid mobile number");
        const existing = await prisma.user.findUnique({ where: { phone } });
        if (!existing) {
            await prisma.user.create({ data: { phone, name: application.name, city: application.city, role: "FRANCHISE" } });
        } else if (existing.role === "USER") {
            await prisma.user.update({ where: { id: existing.id }, data: { role: "FRANCHISE" } });
        }
    },
);
