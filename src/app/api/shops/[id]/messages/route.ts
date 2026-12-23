import prisma from "@/lib/prisma";
import { route } from "@/lib/http";
import { managedShop } from "@/lib/shops";

/** Marks every message as read. */
export const PATCH = route({ access: "user" }, async ({ user, params }) => {
    const shop = await managedShop(user, params.id);
    await prisma.shopMessage.updateMany({ where: { shopId: shop.id, readAt: null }, data: { readAt: new Date() } });
});
