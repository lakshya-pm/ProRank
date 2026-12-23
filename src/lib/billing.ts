import type { Prisma, User } from "@prisma/client";
import prisma from "./prisma";
import { endpoints } from "./env";
import { ApiError } from "./http";
import { hmac, safeEqual } from "./secrets";
import { indianMobile } from "./utils";
import { COIN_PACKS, PLANS, isPlanId, type Currency, type PlanId } from "./plans";

// ─── Plans ───

export async function activePlan(userId: string): Promise<{ id: PlanId; endsAt: Date | null }> {
    const sub = await prisma.subscription.findUnique({ where: { userId } });
    if (sub && sub.status === "ACTIVE" && sub.endDate > new Date() && isPlanId(sub.planId)) {
        return { id: sub.planId, endsAt: sub.endDate };
    }
    return { id: "free", endsAt: null };
}

// ─── Coins ───

/**
 * Takes the coins first, then does the work, and gives them back if the work fails.
 * The balance can never go below zero, even with two requests at once.
 */
export async function withCoins<T>(userId: string, cost: number, description: string, work: () => Promise<T>): Promise<T> {
    if (cost <= 0) return work();
    await prisma.$transaction(async (tx) => {
        const taken = await tx.user.updateMany({
            where: { id: userId, coinBalance: { gte: cost } },
            data: { coinBalance: { decrement: cost } },
        });
        if (taken.count === 0) throw new ApiError(402, `You need ${cost} coins for this. Add coins or upgrade your plan.`);
        await tx.transaction.create({ data: { userId, type: "COIN_USE", amount: 0, coins: -cost, description } });
    });
    try {
        return await work();
    } catch (error) {
        await prisma.$transaction([
            prisma.user.update({ where: { id: userId }, data: { coinBalance: { increment: cost } } }),
            prisma.transaction.create({
                data: { userId, type: "COIN_USE", amount: 0, coins: cost, description: `Refund: ${description}` },
            }),
        ]);
        throw error;
    }
}

// ─── Orders ───

export interface OrderRequest {
    kind: "COINS" | "PLAN";
    itemId: string;
    months?: number;
    currency: Currency;
}

/**
 * What an order costs and gives, in paise or cents. Decided on the server from the price list.
 * `agreed` is a total settled in person, used instead of the list price. Only admins can pass it.
 * `setupPaid` is what this customer already paid for setup, so moving to a bigger plan costs only the difference.
 */
export function priceOrder({ kind, itemId, months = 1, currency }: OrderRequest, setupPaid = 0, agreed?: number) {
    if (kind === "COINS") {
        const pack = COIN_PACKS.find((p) => p.id === itemId);
        if (!pack) throw new ApiError(400, "That coin pack does not exist");
        return { amount: pack[currency] * 100, setup: 0, coins: pack.coins, months: 0, label: `${pack.coins} coins` };
    }
    const plan = isPlanId(itemId) ? PLANS[itemId] : null;
    if (!plan || itemId === "free") throw new ApiError(400, "That plan does not exist");
    if (!Number.isInteger(months) || months < 1 || months > 12) throw new ApiError(400, "Choose 1 to 12 months");
    const bought = { coins: plan.coinsPerMonth * months, months };
    const length = months === 1 ? "1 month" : `${months} months`;
    const due = Math.max(0, (plan.price?.[currency].setup ?? 0) * 100 - setupPaid);
    // An agreed total settles the setup too, even at a discount, so it is not asked for again.
    if (agreed !== undefined) return { ...bought, amount: agreed, setup: due, label: `${plan.name} plan, ${length}` };
    if (!plan.price) throw new ApiError(400, "Enterprise has no fixed price. Please talk to us.");
    const { monthly } = plan.price[currency];
    return {
        amount: monthly * months * 100 + due,
        setup: due,
        ...bought,
        label: `${plan.name} plan, ${length}${due ? " with setup" : ""}`,
    };
}

/** Businesses in India pay in rupees, everybody else in dollars. */
export async function currencyFor(user: Pick<User, "id" | "phone">): Promise<Currency> {
    const shop = await prisma.shop.findFirst({ where: { ownerId: user.id }, orderBy: { createdAt: "asc" }, select: { country: true } });
    if (shop) return shop.country === "IN" ? "INR" : "USD";
    // Only Indian numbers can sign in by phone.
    return indianMobile(user.phone) ? "INR" : "USD";
}

export async function setupPaid(userId: string, currency: Currency): Promise<number> {
    const paid = await prisma.paymentOrder.aggregate({ where: { userId, currency, status: "PAID" }, _sum: { setup: true } });
    return paid._sum.setup || 0;
}

export async function createGatewayOrder(userId: string, request: OrderRequest) {
    const { label, ...priced } = priceOrder(request, await setupPaid(userId, request.currency));
    const { kind, itemId, currency } = request;
    const order = await prisma.paymentOrder.create({ data: { userId, kind, itemId, currency, ...priced } });
    const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString("base64");
    const res = await fetch(`${endpoints.razorpay()}/orders`, {
        method: "POST",
        headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
        body: JSON.stringify({ amount: priced.amount, currency, receipt: order.id, notes: { order: order.id } }),
        signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) {
        console.error("[payments] order refused", res.status, await res.text());
        throw new ApiError(502, "The payment service did not respond. You have not been charged.");
    }
    const gateway = (await res.json()) as { id: string };
    await prisma.paymentOrder.update({ where: { id: order.id }, data: { gatewayId: gateway.id } });
    return { orderId: gateway.id, amount: priced.amount, currency, label };
}

/** Checks the signature Razorpay gives the browser after a payment. */
export function checkoutSignatureValid(orderId: string, paymentId: string, signature: string): boolean {
    const secret = process.env.RAZORPAY_KEY_SECRET;
    return !!secret && safeEqual(hmac(secret, `${orderId}|${paymentId}`), signature);
}

/** Checks a webhook body. Needs the exact bytes that were sent. */
export function webhookSignatureValid(rawBody: string, signature: string): boolean {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
    return !!secret && safeEqual(hmac(secret, rawBody), signature);
}

/**
 * Marks an order paid and hands over what it bought, exactly once.
 * The browser and the webhook can both call this for the same payment.
 */
export async function fulfilOrder(where: { id: string } | { gatewayId: string }, paymentId: string | null) {
    return prisma.$transaction(async (tx) => {
        const order = await tx.paymentOrder.findUnique({ where: where as Prisma.PaymentOrderWhereUniqueInput });
        if (!order) throw new ApiError(404, "We could not find that order");
        const claimed = await tx.paymentOrder.updateMany({
            where: { id: order.id, status: "CREATED" },
            data: { status: "PAID", paidAt: new Date(), paymentId },
        });
        if (claimed.count === 0) return { order, alreadyDone: true };

        if (order.coins > 0) {
            await tx.user.update({ where: { id: order.userId }, data: { coinBalance: { increment: order.coins } } });
        }
        if (order.kind === "PLAN") {
            const now = new Date();
            const current = await tx.subscription.findUnique({ where: { userId: order.userId } });
            // Renewing the same plan early adds to the time left.
            const extend =
                current && current.status === "ACTIVE" && current.planId === order.itemId && current.endDate > now;
            const endDate = new Date(extend ? current.endDate : now);
            endDate.setMonth(endDate.getMonth() + order.months);
            const data = {
                planId: order.itemId,
                cycle: "MONTHLY" as const,
                startDate: extend ? current.startDate : now,
                endDate,
                status: "ACTIVE" as const,
            };
            await tx.subscription.upsert({
                where: { userId: order.userId },
                create: { userId: order.userId, ...data },
                update: data,
            });
        }
        await tx.transaction.create({
            data: {
                userId: order.userId,
                type: order.kind === "PLAN" ? "SUB_BUY" : "COIN_BUY",
                amount: order.amount,
                currency: order.currency,
                coins: order.coins,
                description:
                    order.kind === "PLAN" && isPlanId(order.itemId)
                        ? `${PLANS[order.itemId].name} plan, ${order.months === 1 ? "1 month" : `${order.months} months`}${order.setup ? " with setup" : ""}`
                        : `${order.coins} coins`,
                refId: paymentId || order.id,
            },
        });
        return { order, alreadyDone: false };
    });
}
