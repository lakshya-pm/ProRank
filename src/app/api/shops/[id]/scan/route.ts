import { z } from "zod";
import prisma from "@/lib/prisma";
import { ApiError, route } from "@/lib/http";
import { withCoins } from "@/lib/billing";
import { COIN_COSTS } from "@/lib/plans";
import { rateLimit } from "@/lib/rate-limit";
import { runScan } from "@/lib/scans";
import { searchTerm } from "@/lib/schemas";
import { managedShop } from "@/lib/shops";

export const maxDuration = 120;

/** Checks one search now, from 25 places around the business. */
export const POST = route({ access: "user", body: z.object({ term: searchTerm }) }, async ({ user, params, body }) => {
    const shop = await managedShop(user, params.id);
    if (!(await prisma.searchTerm.findUnique({ where: { shopId_text: { shopId: shop.id, text: body.term } } }))) {
        throw new ApiError(404, "Add that search first");
    }
    await rateLimit(`scan:${shop.id}:${body.term}`, 3, 3600, "Rankings hardly move within an hour. Please check again later.");
    const scan = await withCoins(shop.ownerId, COIN_COSTS.RANK, `Rank check: ${body.term}`, () => runScan(shop, body.term));
    return { id: scan.id };
});
