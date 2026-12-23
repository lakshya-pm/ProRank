import { z } from "zod";
import prisma from "@/lib/prisma";
import { ApiError, route } from "@/lib/http";
import { activePlan } from "@/lib/billing";
import { PLANS } from "@/lib/plans";
import { searchTerm } from "@/lib/schemas";
import { managedShop } from "@/lib/shops";

const body = z.object({ text: searchTerm });

/** Starts tracking a search. */
export const POST = route({ access: "user", body }, async ({ user, params, body }) => {
    const shop = await managedShop(user, params.id);
    const plan = PLANS[(await activePlan(shop.ownerId)).id];
    const terms = await prisma.searchTerm.findMany({ where: { shopId: shop.id } });
    if (terms.some((t) => t.text === body.text)) throw new ApiError(409, "You already track that search");
    if (terms.length >= plan.terms) {
        throw new ApiError(402, `The ${plan.name} plan tracks ${plan.terms === 1 ? "one search" : `${plan.terms} searches`}. Remove one to add another.`);
    }
    await prisma.searchTerm.create({ data: { shopId: shop.id, text: body.text } });
});

/** Stops tracking a search. Its past checks are deleted too. */
export const DELETE = route({ access: "user", body }, async ({ user, params, body }) => {
    const shop = await managedShop(user, params.id);
    await prisma.$transaction([
        prisma.searchTerm.deleteMany({ where: { shopId: shop.id, text: body.text } }),
        prisma.rankScan.deleteMany({ where: { shopId: shop.id, term: body.text } }),
    ]);
});
