import { z } from "zod";
import prisma from "@/lib/prisma";
import { route } from "@/lib/http";
import { endSession } from "@/lib/auth";

export const PATCH = route({ access: "user", body: z.object({ name: z.string().trim().max(80) }) }, async ({ user, body }) => {
    await prisma.user.update({ where: { id: user.id }, data: { name: body.name || null } });
});

/** Deletes the account: shops, messages, tokens and contact details. Payment records stay, as tax law requires. */
export const DELETE = route({ access: "user", body: z.object({ confirm: z.literal("DELETE", "Type DELETE to confirm") }) }, async ({ user }) => {
    const id = user.id;
    const locationId = { in: (await prisma.location.findMany({ where: { platform: { userId: id } }, select: { id: true } })).map((l) => l.id) };
    await prisma.$transaction([
        prisma.post.deleteMany({ where: { userId: id } }),
        prisma.shop.deleteMany({ where: { ownerId: id } }),
        prisma.review.deleteMany({ where: { locationId } }),
        prisma.autoReplySetting.deleteMany({ where: { locationId } }),
        prisma.healthReport.deleteMany({ where: { locationId } }),
        prisma.citation.deleteMany({ where: { locationId } }),
        prisma.qrFeedback.deleteMany({ where: { magicQr: { locationId } } }),
        prisma.magicQr.deleteMany({ where: { locationId } }),
        prisma.platform.deleteMany({ where: { userId: id } }),
        prisma.photo.deleteMany({ where: { userId: id } }),
        prisma.asset.deleteMany({ where: { userId: id } }),
        prisma.keyword.deleteMany({ where: { userId: id } }),
        prisma.chatMessage.deleteMany({ where: { userId: id } }),
        prisma.agentLog.deleteMany({ where: { userId: id } }),
        prisma.whatsAppLink.deleteMany({ where: { userId: id } }),
        prisma.user.updateMany({ where: { managedById: id }, data: { managedById: null } }),
        prisma.user.update({
            where: { id },
            data: {
                phone: `deleted_${id}`,
                email: null,
                emailVerified: false,
                name: null,
                avatarUrl: null,
                businessName: null,
                city: null,
                isActive: false,
                managedById: null,
                sessionVersion: { increment: 1 },
            },
        }),
    ]);
    await endSession();
});
