import { z } from "zod";
import prisma from "@/lib/prisma";
import { route } from "@/lib/http";

const body = z.object({
    status: z.enum(["LIVE", "REJECTED", "SUSPENDED"]).optional(),
    visited: z.boolean().optional(),
    note: z.string().trim().max(300).optional(),
});

export const PATCH = route({ access: "admin", body }, async ({ params, body }) => {
    await prisma.shop.update({
        where: { id: params.id },
        data: {
            ...(body.status ? { status: body.status, reviewNote: body.note || null } : {}),
            ...(body.visited === undefined ? {} : { visitedAt: body.visited ? new Date() : null }),
        },
    });
});
