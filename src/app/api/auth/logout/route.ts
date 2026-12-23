import { z } from "zod";
import prisma from "@/lib/prisma";
import { route } from "@/lib/http";
import { currentUser, endSession } from "@/lib/auth";

export const POST = route({ access: "public", body: z.object({ everywhere: z.boolean().optional() }) }, async ({ body }) => {
    if (body.everywhere) {
        const user = await currentUser();
        if (user) await prisma.user.update({ where: { id: user.id }, data: { sessionVersion: { increment: 1 } } });
    }
    await endSession();
});
