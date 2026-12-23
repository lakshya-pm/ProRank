import prisma from "@/lib/prisma";
import { ApiError, route } from "@/lib/http";
import { managedShop } from "@/lib/shops";

/** Asks for the shop to be listed. An admin checks every shop once before it goes live. */
export const POST = route({ access: "user" }, async ({ user, params }) => {
    const shop = await managedShop(user, params.id);
    if (shop.status === "LIVE") throw new ApiError(409, "Your shop is already live");
    if (shop.status === "SUSPENDED") throw new ApiError(403, "This shop was taken down. Please contact support@prorank.in.");
    if (!shop.whatsapp && !shop.phone) throw new ApiError(400, "Add a WhatsApp or phone number first, so buyers can reach you");
    if (!shop.shopNumber && !shop.lane && !shop.landmark) throw new ApiError(400, "Add your shop number or lane first, so buyers can find you");
    await prisma.shop.update({ where: { id: shop.id }, data: { status: "PENDING", reviewNote: null } });
});
