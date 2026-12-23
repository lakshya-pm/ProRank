import { ApiError, route } from "@/lib/http";
import { fulfilOrder, webhookSignatureValid } from "@/lib/billing";

/** Razorpay calls this after every payment, so a customer who closes the page still gets what they paid for. */
export const POST = route({ access: "public" }, async ({ req }) => {
    const raw = await req.text();
    if (!webhookSignatureValid(raw, req.headers.get("x-razorpay-signature") || "")) throw new ApiError(401, "Not allowed");
    const event = JSON.parse(raw);
    if (event.event === "order.paid" || event.event === "payment.captured") {
        const payment = event.payload?.payment?.entity;
        if (payment?.order_id) {
            try {
                await fulfilOrder({ gatewayId: payment.order_id }, payment.id);
            } catch (error) {
                // Orders from other products on the same Razorpay account are not ours to handle.
                if (!(error instanceof ApiError && error.status === 404)) throw error;
            }
        }
    }
});
