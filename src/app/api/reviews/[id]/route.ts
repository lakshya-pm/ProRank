import { z } from "zod";
import prisma from "@/lib/prisma";
import { ApiError, route } from "@/lib/http";
import { writeReply } from "@/lib/ai";
import { withCoins } from "@/lib/billing";
import { shopFacts } from "@/lib/growth";
import { COIN_COSTS } from "@/lib/plans";
import { publishReply } from "@/lib/reviews";
import { managedShop } from "@/lib/shops";

const body = z.discriminatedUnion("action", [
    z.object({ action: z.literal("draft") }),
    z.object({ action: z.literal("send"), reply: z.string().trim().min(2, "Write a reply first").max(4000) }),
]);

/** Writes a draft reply, or sends the owner's reply to Google. */
export const POST = route({ access: "user", body }, async ({ user, params, body }) => {
    const review = await prisma.review.findUnique({ where: { id: params.id }, include: { location: { include: { shop: true } } } });
    if (!review?.location.shop) throw new ApiError(404, "We could not find that review");
    const { id } = await managedShop(user, review.location.shop.id);

    if (body.action === "send") {
        await publishReply(review.id, body.reply);
        return {};
    }
    const shop = await prisma.shop.findUniqueOrThrow({ where: { id }, include: { market: true, products: true } });
    const reply = await withCoins(shop.ownerId, COIN_COSTS.REPLY, `Reply to ${review.reviewer}`, () =>
        writeReply(shopFacts(shop), { rating: review.rating, text: review.content || "", reviewer: review.reviewer }),
    );
    await prisma.review.update({ where: { id: review.id }, data: { replyDraft: reply } });
    return { reply };
});
