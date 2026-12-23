import { z } from "zod";
import prisma from "@/lib/prisma";
import { ApiError, route } from "@/lib/http";
import { findBusinesses } from "@/lib/listings";
import { rateLimit } from "@/lib/rate-limit";
import { listingFields } from "@/lib/scans";
import { googleLink, managedShop } from "@/lib/shops";
import { readListing, signListing } from "@/lib/ticket";

/** Looks for the business on Google Maps, so the owner can pick theirs. */
export const GET = route({ access: "user" }, async ({ user, params, query }) => {
    const shop = await managedShop(user, params.id);
    await rateLimit(`place-search:${user.id}`, 20, 3600);
    const name = (query.get("q") || shop.name).slice(0, 100);
    const found = await findBusinesses(name, shop.city || "", shop.country);
    return { listings: await Promise.all(found.map(async (listing) => ({ ...listing, ticket: await signListing(listing) }))) };
});

const body = z.union([
    z.object({ ticket: z.string().max(4000) }),
    z.object({ link: z.string().max(500) }),
    z.object({ locationId: z.string().max(40) }),
]);

/** Links the business to its Google listing: one picked from search, a pasted review link, or a connected profile. */
export const POST = route({ access: "user", body }, async ({ user, params, body }) => {
    const shop = await managedShop(user, params.id);
    if ("ticket" in body) {
        const listing = await readListing(body.ticket);
        // Another listing means the old rank checks were about another business.
        const moved = shop.googlePlaceId && shop.googlePlaceId !== listing.placeId;
        await prisma.$transaction([
            ...(moved ? [prisma.rankScan.deleteMany({ where: { shopId: shop.id } })] : []),
            prisma.shop.update({
                where: { id: shop.id },
                data: { googlePlaceId: listing.placeId, googleReviewUrl: null, lat: listing.lat, lng: listing.lng, ...listingFields(listing) },
            }),
        ]);
        return { name: listing.name };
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
    if (location.shop && location.shop.id !== shop.id) throw new ApiError(409, "That listing is linked to another of your businesses");
    await prisma.shop.update({
        where: { id: shop.id },
        data: { locationId: location.id, ...(location.googleReviewUrl ? { googleReviewUrl: location.googleReviewUrl } : {}) },
    });
    return {};
});
