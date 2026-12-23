import { route } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { syncReviews } from "@/lib/reviews";
import { managedShop } from "@/lib/shops";

export const POST = route({ access: "user" }, async ({ user, params }) => {
    const shop = await managedShop(user, params.id);
    await rateLimit(`sync:${shop.id}`, 6, 3600, "Reviews were checked a moment ago. Please try again later.");
    return syncReviews(shop.id);
});
