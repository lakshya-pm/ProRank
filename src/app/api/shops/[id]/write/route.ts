import { z } from "zod";
import prisma from "@/lib/prisma";
import { route } from "@/lib/http";
import { drawImage, suggestTerms, writeCaption, writeDescription } from "@/lib/ai";
import { withCoins } from "@/lib/billing";
import { LANGUAGES } from "@/lib/categories";
import { shopFacts } from "@/lib/growth";
import { COIN_COSTS } from "@/lib/plans";
import { managedShop } from "@/lib/shops";
import { savePhoto } from "@/lib/storage";

const topic = z.string().trim().min(3, "Say what the post is about").max(300, "Please keep it under 300 characters");
const body = z.discriminatedUnion("what", [
    z.object({ what: z.literal("caption"), topic, language: z.enum(LANGUAGES).optional() }),
    z.object({ what: z.literal("description"), language: z.enum(LANGUAGES).optional() }),
    z.object({ what: z.literal("image"), topic }),
    z.object({ what: z.literal("terms") }),
]);

/** Everything the AI can write or draw for a shop. Nothing is published from here. */
export const POST = route({ access: "user", body }, async ({ user, params, body }) => {
    const { id } = await managedShop(user, params.id);
    const shop = await prisma.shop.findUniqueOrThrow({
        where: { id },
        include: { terms: true, products: { orderBy: { sort: "asc" } } },
    });
    if (body.what === "image") {
        return withCoins(shop.ownerId, COIN_COSTS.IMAGE, `Picture: ${body.topic.slice(0, 40)}`, async () => {
            const image = await drawImage(body.topic, shop.category);
            return { url: await savePhoto(user.id, image.data) };
        });
    }
    if (body.what === "terms") {
        const terms = await withCoins(shop.ownerId, COIN_COSTS.REPLY, "Search ideas", () => suggestTerms(shopFacts(shop), shop.terms.map((t) => t.text)));
        return { terms };
    }
    const language = body.language || shop.postLanguage;
    if (body.what === "description") {
        return withCoins(shop.ownerId, COIN_COSTS.CAPTION, "Google description", async () => ({
            description: await writeDescription(shopFacts(shop), language),
        }));
    }
    return withCoins(shop.ownerId, COIN_COSTS.CAPTION, `Post: ${body.topic.slice(0, 40)}`, () =>
        writeCaption(shopFacts(shop), body.topic, language),
    );
});
