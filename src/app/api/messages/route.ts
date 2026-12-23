import { z } from "zod";
import prisma from "@/lib/prisma";
import { ApiError, route } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { mobile } from "@/lib/schemas";

const body = z.object({
    shop: z.string().max(40),
    kind: z.enum(["FEEDBACK", "ENQUIRY"]),
    message: z.string().trim().min(3, "Please write a few words").max(1000, "Please keep it under 1,000 characters"),
    name: z.string().trim().max(60).optional(),
    phone: z.union([z.literal("").transform(() => undefined), mobile]).optional(),
    /** Hidden from people. Only bots fill it in. */
    website: z.string().optional(),
});

/** A private message to a shop, from its page or its QR code. */
export const POST = route({ access: "public", body }, async ({ body, ip }) => {
    if (body.website) return {};
    await rateLimit(`message:${ip}`, 6, 3600, "You have sent several messages. Please try again in an hour.");
    const shop = await prisma.shop.findFirst({ where: { id: body.shop, status: "LIVE" }, select: { id: true } });
    if (!shop) throw new ApiError(404, "This shop is not taking messages right now");
    if (body.kind === "ENQUIRY" && !body.phone) throw new ApiError(400, "Add your mobile number, so the shop can answer");
    await prisma.shopMessage.create({
        data: { shopId: shop.id, kind: body.kind, message: body.message, name: body.name || null, phone: body.phone || null },
    });
});
