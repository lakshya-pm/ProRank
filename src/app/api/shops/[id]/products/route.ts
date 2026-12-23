import { z } from "zod";
import prisma from "@/lib/prisma";
import { ApiError, route } from "@/lib/http";
import { activePlan } from "@/lib/billing";
import { PLANS } from "@/lib/plans";
import { newProduct, parseProductList } from "@/lib/schemas";
import { managedShop } from "@/lib/shops";

const body = z.union([z.object({ list: z.string().min(2).max(20_000) }), newProduct]);

/** Adds one product, or many at once from a pasted price list. */
export const POST = route({ access: "user", body }, async ({ user, params, body }) => {
    const shop = await managedShop(user, params.id);
    const existing = await prisma.product.findMany({ where: { shopId: shop.id }, select: { name: true } });
    const plan = PLANS[(await activePlan(shop.ownerId)).id];
    const room = plan.products - existing.length;

    const names = new Set(existing.map((p) => p.name.toLowerCase()));
    const items = "list" in body ? parseProductList(body.list).filter((p) => !names.has(p.name.toLowerCase())) : [body];
    if (items.length === 0) throw new ApiError(400, "There are no new products in that list");
    if (items.length > room) {
        throw new ApiError(402, `The ${plan.name} plan has room for ${plan.products} products. You can add ${Math.max(room, 0)} more.`);
    }
    await prisma.product.createMany({
        data: items.map((item, i) => ({ ...item, shopId: shop.id, sort: existing.length + i })),
    });
    return { added: items.length };
});
