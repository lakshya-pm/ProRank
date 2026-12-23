import prisma from "@/lib/prisma";
import { ApiError, route } from "@/lib/http";
import { googleToken, updateProfile } from "@/lib/google";
import { contactNumbers, shopFields } from "@/lib/schemas";
import { managedShop } from "@/lib/shops";

const body = shopFields.pick({ description: true, phone: true, website: true, hours: true }).partial();

/** Saves the owner's changes to their Google profile. Google may review them before they show. */
export const PATCH = route({ access: "user", body }, async ({ user, params, body }) => {
    const { id, country } = await managedShop(user, params.id);
    const shop = await prisma.shop.findUniqueOrThrow({ where: { id }, include: { location: { include: { platform: true } } } });
    if (!shop.location) throw new ApiError(409, "Connect Google first");
    const token = await googleToken(shop.location.platform);
    if (!token) throw new ApiError(409, "Please connect Google again");

    const fields = contactNumbers(body, country);
    const change = Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== null && value !== undefined));
    if (Object.keys(change).length === 0) throw new ApiError(400, "Nothing was changed");
    const result = await updateProfile(token, shop.location.externalId, change);
    if (!result.ok) throw new ApiError(502, result.error);
    await prisma.shop.update({ where: { id }, data: change });
});
