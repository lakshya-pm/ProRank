import type { Prisma } from "@prisma/client";
import { Prisma as P } from "@prisma/client";
import prisma from "@/lib/prisma";
import { ApiError, route } from "@/lib/http";
import { isAdmin, isPartner } from "@/lib/auth";
import { activePlan } from "@/lib/billing";
import { PLANS, WELCOME_COINS } from "@/lib/plans";
import { newShop } from "@/lib/schemas";
import { newShopCode, uniqueSlug } from "@/lib/shops";

/**
 * Creates a shop. A shopkeeper makes their own.
 * A partner or admin can make one for a shopkeeper by phone number; that person owns it as soon as they sign in.
 */
export const POST = route({ access: "user", body: newShop }, async ({ user, body }) => {
    const { marketId, ownerPhone, visited, hours, ...fields } = body;
    const market = await prisma.market.findFirst({ where: { id: marketId, isActive: true } });
    if (!market) throw new ApiError(400, "Choose a market from the list");

    let ownerId = user.id;
    if (ownerPhone && ownerPhone !== user.phone) {
        if (!isPartner(user)) throw new ApiError(403, "Only partners can add shops for other people");
        const existing = await prisma.user.findUnique({ where: { phone: ownerPhone } });
        if (existing && existing.managedById !== user.id && !isAdmin(user)) {
            throw new ApiError(409, "This number already has an account. Ask the shopkeeper to sign in and add the shop.");
        }
        if (!existing && !isAdmin(user) && (await prisma.user.count({ where: { managedById: user.id } })) >= user.maxClients) {
            throw new ApiError(403, `You can look after up to ${user.maxClients} shopkeepers`);
        }
        const owner =
            existing ??
            (await prisma.user.create({ data: { phone: ownerPhone, coinBalance: WELCOME_COINS, managedById: user.id } }));
        ownerId = owner.id;
    }

    const plan = PLANS[(await activePlan(ownerId)).id];
    if ((await prisma.shop.count({ where: { ownerId } })) >= plan.shops) {
        throw new ApiError(402, `The ${plan.name} plan has room for ${plan.shops} shop${plan.shops === 1 ? "" : "s"}`);
    }

    const data: Prisma.ShopUncheckedCreateInput = {
        ...fields,
        hours: hours ?? P.DbNull,
        marketId,
        ownerId,
        addedById: ownerId === user.id ? null : user.id,
        slug: await uniqueSlug(marketId, body.name),
        code: newShopCode(),
        // An admin standing in the shop has already checked it.
        ...(isAdmin(user) && visited ? { status: "LIVE", visitedAt: new Date() } : {}),
    };
    const shop = await prisma.shop.create({ data });
    return { shop: { id: shop.id, slug: shop.slug, code: shop.code, status: shop.status } };
});
