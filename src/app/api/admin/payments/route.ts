import { z } from "zod";
import prisma from "@/lib/prisma";
import { ApiError, route } from "@/lib/http";
import { currencyFor, fulfilOrder, priceOrder, setupPaid } from "@/lib/billing";
import { mobile } from "@/lib/schemas";

const body = z.object({
    phone: mobile,
    kind: z.enum(["COINS", "PLAN"]),
    itemId: z.string().max(20),
    months: z.number().int().min(1).max(12).optional(),
    method: z.enum(["CASH", "UPI", "BANK"]),
    reference: z.string().trim().max(60).optional(),
    /** The agreed total, for Enterprise and other special prices. Whole rupees or dollars. */
    amount: z.number().positive().max(10_000_000).optional(),
});

/** Records a payment taken in person, and gives the owner what they paid for. */
export const POST = route({ access: "admin", body }, async ({ user, body }) => {
    const customer = await prisma.user.findUnique({ where: { phone: body.phone } });
    if (!customer) throw new ApiError(404, "No account uses that number. Add their business first.");
    const reference = body.method === "CASH" ? null : body.reference || null;
    if (body.method !== "CASH" && !reference) throw new ApiError(400, "Enter the UPI or bank reference number");
    if (reference && (await prisma.paymentOrder.findUnique({ where: { paymentId: reference } }))) {
        throw new ApiError(409, "That reference number was already recorded");
    }
    const currency = await currencyFor(customer);
    const agreed = body.amount === undefined ? undefined : Math.round(body.amount * 100);
    const { amount, coins, months, setup } = priceOrder({ ...body, currency }, await setupPaid(customer.id, currency), agreed);
    const order = await prisma.paymentOrder.create({
        data: { userId: customer.id, kind: body.kind, itemId: body.itemId, amount, currency, setup, coins, months, method: body.method, recordedBy: user.id },
    });
    await fulfilOrder({ id: order.id }, reference);
    return { amount, currency };
});
