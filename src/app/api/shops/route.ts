import type { Prisma } from "@prisma/client";
import { Prisma as P } from "@prisma/client";
import prisma from "@/lib/prisma";
import { ApiError, route } from "@/lib/http";
import { isAdmin, isPartner } from "@/lib/auth";
import { activePlan } from "@/lib/billing";
import { fullNumber } from "@/lib/countries";
import { PLANS, WELCOME_COINS } from "@/lib/plans";
import { listingFields } from "@/lib/scans";
import { contactNumbers, newShop } from "@/lib/schemas";
import { newShopCode } from "@/lib/shops";
import { readListing } from "@/lib/ticket";

/**
 * Adds a business. Owners add their own.
 * A partner or admin can add one for its owner by phone number; that person owns it as soon as they sign in.
 */
export const POST = route({ access: "user", body: newShop }, async ({ user, body }) => {
    const { ownerPhone, ticket, term, hours, ...fields } = body;
    const country = fields.country || "IN";
    const listing = ticket ? await readListing(ticket) : null;

    let ownerId = user.id;
    if (ownerPhone && ownerPhone !== user.phone) {
        if (!isPartner(user)) throw new ApiError(403, "Only partners can add a business for someone else");
        const existing = await prisma.user.findUnique({ where: { phone: ownerPhone } });
        if (existing && existing.managedById !== user.id && !isAdmin(user)) {
            throw new ApiError(409, "This number already has an account. Ask the owner to sign in and add the business.");
        }
        if (!existing && !isAdmin(user) && (await prisma.user.count({ where: { managedById: user.id } })) >= user.maxClients) {
            throw new ApiError(403, `You can look after up to ${user.maxClients} owners`);
        }
        const owner =
            existing ??
            (await prisma.user.create({ data: { phone: ownerPhone, coinBalance: WELCOME_COINS, managedById: user.id } }));
        ownerId = owner.id;
    }

    const plan = PLANS[(await activePlan(ownerId)).id];
    if ((await prisma.shop.count({ where: { ownerId } })) >= plan.shops) {
        throw new ApiError(402, `The ${plan.name} plan covers ${plan.shops} location${plan.shops === 1 ? "" : "s"}`);
    }

    const data: Prisma.ShopUncheckedCreateInput = {
        // What Google already shows is used until the owner says otherwise.
        ...(listing && {
            googlePlaceId: listing.placeId,
            lat: listing.lat,
            lng: listing.lng,
            address: listing.address || null,
            phone: listing.phone && fullNumber(listing.phone, country),
            website: listing.website,
            ...listingFields(listing),
        }),
        ...contactNumbers(fields, country),
        hours: hours ?? P.DbNull,
        ownerId,
        addedById: ownerId === user.id ? null : user.id,
        code: newShopCode(),
        ...(term ? { terms: { create: { text: term } } } : {}),
    };
    const shop = await prisma.shop.create({ data });
    return { shop: { id: shop.id, code: shop.code } };
});
