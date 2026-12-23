import { z } from "zod";
import { ApiError, route } from "@/lib/http";
import { createGatewayOrder, currencyFor } from "@/lib/billing";
import { configured } from "@/lib/env";
import { rateLimit } from "@/lib/rate-limit";

const body = z.object({
    kind: z.enum(["COINS", "PLAN"]),
    itemId: z.string().max(20),
    months: z.number().int().min(1).max(12).optional(),
});

export const POST = route({ access: "user", body }, async ({ user, body }) => {
    if (!configured.payments()) throw new ApiError(503, "Online payment is not set up yet. Please contact us to pay by UPI or cash.");
    await rateLimit(`order:${user.id}`, 20, 3600);
    return { ...(await createGatewayOrder(user.id, { ...body, currency: await currencyFor(user) })), keyId: process.env.RAZORPAY_KEY_ID };
});
