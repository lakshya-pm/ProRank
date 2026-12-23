import { route } from "@/lib/http";
import { runAutopilot } from "@/lib/growth";
import { managedShop } from "@/lib/shops";

export const maxDuration = 120;

export const POST = route({ access: "user" }, async ({ user, params }) => {
    const shop = await managedShop(user, params.id);
    return { steps: await runAutopilot(shop.id) };
});
