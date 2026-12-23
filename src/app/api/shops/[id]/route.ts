import { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import { route } from "@/lib/http";
import { contactNumbers, shopFields } from "@/lib/schemas";
import { managedShop } from "@/lib/shops";

export const PATCH = route({ access: "user", body: shopFields.partial() }, async ({ user, params, body }) => {
    const shop = await managedShop(user, params.id);
    const { hours, ...fields } = body;
    await prisma.shop.update({
        where: { id: shop.id },
        data: { ...contactNumbers(fields, fields.country || shop.country), ...(hours !== undefined ? { hours: hours ?? Prisma.DbNull } : {}) },
    });
});
