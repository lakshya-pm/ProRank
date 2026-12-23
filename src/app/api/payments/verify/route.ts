import { z } from "zod";
import prisma from "@/lib/prisma";
import { ApiError, route } from "@/lib/http";
import { checkoutSignatureValid, fulfilOrder } from "@/lib/billing";

const body = z.object({ orderId: z.string().max(60), paymentId: z.string().max(60), signature: z.string().max(200) });

/** Called by the browser after paying. What the order was worth comes from our own record of it. */
export const POST = route({ access: "user", body }, async ({ user, body }) => {
    if (!checkoutSignatureValid(body.orderId, body.paymentId, body.signature)) {
        throw new ApiError(400, "We could not confirm this payment. If money was taken, it will be added within a few minutes.");
    }
    const order = await prisma.paymentOrder.findUnique({ where: { gatewayId: body.orderId } });
    if (!order || order.userId !== user.id) throw new ApiError(404, "We could not find that order");
    await fulfilOrder({ id: order.id }, body.paymentId);
});
