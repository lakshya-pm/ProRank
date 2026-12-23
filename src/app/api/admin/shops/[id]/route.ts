import { z } from "zod";
import prisma from "@/lib/prisma";
import { route } from "@/lib/http";

/** Pauses a business or switches it back on. While paused, autopilot, the assistant and the QR page are off. */
export const PATCH = route({ access: "admin", body: z.object({ isActive: z.boolean() }) }, async ({ params, body }) => {
    await prisma.shop.update({ where: { id: params.id }, data: { isActive: body.isActive } });
});
