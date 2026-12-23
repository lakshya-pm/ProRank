import prisma from "@/lib/prisma";
import { ApiError, route } from "@/lib/http";
import { postFields } from "@/lib/post-schema";
import { managedShop } from "@/lib/shops";

export const POST = route({ access: "user", body: postFields.partial().required({ caption: true }) }, async ({ user, params, body }) => {
    const shop = await managedShop(user, params.id);
    if (body.scheduledFor && !body.platforms?.length) throw new ApiError(400, "Choose where to post it");
    const post = await prisma.post.create({
        data: {
            ...body,
            userId: shop.ownerId,
            shopId: shop.id,
            mode: "MANUAL",
            status: body.scheduledFor ? "SCHEDULED" : "DRAFT",
        },
    });
    return { id: post.id };
});
