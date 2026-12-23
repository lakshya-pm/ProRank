import { z } from "zod";
import prisma from "@/lib/prisma";
import { ApiError, route } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { getPlace, searchPlaces } from "@/lib/places";
import { googleLink, managedShop } from "@/lib/shops";

/** Looks for the shop on Google Maps, so the owner can pick theirs. */
export const GET = route({ access: "user" }, async ({ user, params, query }) => {
    const shop = await managedShop(user, params.id);
    await rateLimit(`place-search:${user.id}`, 20, 3600);
    const q = (query.get("q") || shop.name).slice(0, 100);
    return { places: await searchPlaces(`${q}, ${shop.market.name}, ${shop.market.city}`, 5) };
});

const body = z.union([
    z.object({ placeId: z.string().regex(/^[\w-]{10,300}$/) }),
    z.object({ link: z.string().max(500) }),
    z.object({ locationId: z.string().max(40) }),
]);

/** Links the shop to its Google listing: a place picked from search, a pasted review link, or a connected profile. */
export const POST = route({ access: "user", body }, async ({ user, params, body }) => {
    const shop = await managedShop(user, params.id);
    if ("placeId" in body) {
        const place = await getPlace(body.placeId);
        await prisma.shop.update({ where: { id: shop.id }, data: { googlePlaceId: place.id, googleReviewUrl: null } });
        return { name: place.name };
    }
    if ("link" in body) {
        const link = googleLink(body.link);
        if (!link) throw new ApiError(400, "That is not a Google review link. It usually starts with https://g.page/ or https://maps.app.goo.gl/");
        await prisma.shop.update({ where: { id: shop.id }, data: { googleReviewUrl: link } });
        return {};
    }
    const location = await prisma.location.findFirst({
        where: { id: body.locationId, platform: { userId: shop.ownerId, type: "GOOGLE" } },
        include: { shop: { select: { id: true } } },
    });
    if (!location) throw new ApiError(404, "That Google listing is not connected");
    if (location.shop && location.shop.id !== shop.id) throw new ApiError(409, "That listing is linked to another of your shops");
    await prisma.shop.update({
        where: { id: shop.id },
        data: { locationId: location.id, ...(location.googleReviewUrl ? { googleReviewUrl: location.googleReviewUrl } : {}) },
    });
    return {};
});
