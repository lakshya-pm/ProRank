import { z } from "zod";
import prisma from "@/lib/prisma";
import { ApiError, route } from "@/lib/http";
import { fulfilOrder, priceOrder } from "@/lib/billing";
import { mobile } from "@/lib/schemas";

const body = z.object({
    phone: mobile,
    kind: z.enum(["COINS", "PLAN"]),
    itemId: z.string().max(20),
    months: z.union([z.literal(1), z.literal(12)]).optional(),
    method: z.enum(["CASH", "UPI", "BANK"]),
    reference: z.string().trim().max(60).optional(),
});

/** Records a payment taken in person, and gives the shopkeeper what they paid for. */
export const POST = route({ access: "admin", body }, async ({ user, body }) => {
    const customer = await prisma.user.findUnique({ where: { phone: body.phone } });
    if (!customer) throw new ApiError(404, "No account uses that number. Add their shop first.");
    const reference = body.method === "CASH" ? null : body.reference || null;
    if (body.method !== "CASH" && !reference) throw new ApiError(400, "Enter the UPI or bank reference number");
    if (reference && (await prisma.paymentOrder.findUnique({ where: { paymentId: reference } }))) {
        throw new ApiError(409, "That reference number was already recorded");
    }
    const { amount, coins, months } = priceOrder(body);
    const order = await prisma.paymentOrder.create({
        data: { userId: customer.id, kind: body.kind, itemId: body.itemId, amount, coins, months, method: body.method, recordedBy: user.id },
    });
    await fulfilOrder({ id: order.id }, reference);
    return { amount };
});
