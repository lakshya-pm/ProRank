import prisma from "@/lib/prisma";
import { ApiError, route } from "@/lib/http";

/** Disconnects an account and deletes the tokens and reviews that came with it. */
export const DELETE = route({ access: "user" }, async ({ user, params }) => {
    const platform = await prisma.platform.findFirst({ where: { id: params.id, userId: user.id }, include: { locations: true } });
    if (!platform) throw new ApiError(404, "That account is not connected");
    const locationId = { in: platform.locations.map((l) => l.id) };
    await prisma.$transaction([
        prisma.review.deleteMany({ where: { locationId } }),
        prisma.autoReplySetting.deleteMany({ where: { locationId } }),
        prisma.healthReport.deleteMany({ where: { locationId } }),
        prisma.citation.deleteMany({ where: { locationId } }),
        prisma.qrFeedback.deleteMany({ where: { magicQr: { locationId } } }),
        prisma.magicQr.deleteMany({ where: { locationId } }),
        prisma.post.updateMany({ where: { locationId }, data: { locationId: null } }),
        prisma.platform.delete({ where: { id: platform.id } }),
    ]);
});
