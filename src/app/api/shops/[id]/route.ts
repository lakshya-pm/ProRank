import { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import { route } from "@/lib/http";
import { isAdmin } from "@/lib/auth";
import { shopFields } from "@/lib/schemas";
import { managedShop } from "@/lib/shops";

export const PATCH = route({ access: "user", body: shopFields.partial() }, async ({ user, params, body }) => {
    const shop = await managedShop(user, params.id);
    const { hours, ...fields } = body;
    // The "visited" badge vouches for the name, number and address. If they change, someone has to look again.
    const identity = ["name", "whatsapp", "phone", "shopNumber", "lane"] as const;
    const changed = identity.some((key) => key in fields && fields[key] !== shop[key]);
    // The page address stays the same after a rename, so links and printed codes keep working.
    await prisma.shop.update({
        where: { id: shop.id },
        data: {
            ...fields,
            ...(hours !== undefined ? { hours: hours ?? Prisma.DbNull } : {}),
            ...(changed && !isAdmin(user) ? { visitedAt: null } : {}),
        },
    });
});
