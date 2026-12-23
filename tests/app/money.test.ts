import crypto from "crypto";
import { describe, expect, it } from "vitest";
import { coins, db, givePlan, newPhone, sent, shopkeeper, signIn, Visitor } from "./client";
import { secrets } from "./env";

const sign = (secret: string, text: string) => crypto.createHmac("sha256", secret).update(text).digest("hex");
const paid = (orderId: string, paymentId = `pay_${crypto.randomUUID()}`) => ({
    orderId,
    paymentId,
    signature: sign(secrets.RAZORPAY_KEY_SECRET, `${orderId}|${paymentId}`),
});
const webhook = (orderId: string, paymentId: string) => {
    const body = JSON.stringify({ event: "payment.captured", payload: { payment: { entity: { id: paymentId, order_id: orderId } } } });
    return new Visitor().post("/api/payments/webhook", body, { "x-razorpay-signature": sign(secrets.RAZORPAY_WEBHOOK_SECRET, body) });
};

describe("paying online", () => {
    it("charges the listed price, whatever the browser says", async () => {
        const user = await signIn();
        const order = await user.post("/api/payments/order", { kind: "COINS", itemId: "starter", amount: 1, coins: 999999 });
        const [request] = await sent((s) => s.path === "/razorpay/orders" && s.body.includes(`"amount":${order.data.amount}`));
        expect(JSON.parse(request.body).amount).toBe(19900);
        await user.post("/api/payments/verify", { ...paid(order.data.orderId), coins: 999999 });
        expect(await coins(user.id)).toBe(600);
    });

    it("gives what was bought once, even when browser and webhook both report it", async () => {
        const user = await signIn();
        const { data } = await user.post("/api/payments/order", { kind: "PLAN", itemId: "shop", months: 1 });
        const proof = paid(data.orderId);
        await Promise.all([
            user.post("/api/payments/verify", proof),
            user.post("/api/payments/verify", proof),
            webhook(data.orderId, proof.paymentId),
            webhook(data.orderId, proof.paymentId),
        ]);
        expect(await coins(user.id)).toBe(600);
        const sub = await db.subscription.findUniqueOrThrow({ where: { userId: user.id } });
        expect(sub.planId).toBe("shop");
        expect((sub.endDate.getTime() - Date.now()) / 86_400_000).toBeLessThan(32);
        expect(await db.transaction.count({ where: { userId: user.id } })).toBe(1);
    });

    it("refuses forged proofs and other people's orders", async () => {
        const [user, other] = await Promise.all([signIn(), signIn()]);
        const { data } = await user.post("/api/payments/order", { kind: "COINS", itemId: "pro" });
        expect((await user.post("/api/payments/verify", { ...paid(data.orderId), signature: "0".repeat(64) })).status).toBe(400);
        expect((await other.post("/api/payments/verify", paid(data.orderId))).status).toBe(404);
        const body = JSON.stringify({ event: "payment.captured", payload: { payment: { entity: { id: "p", order_id: data.orderId } } } });
        expect((await new Visitor().post("/api/payments/webhook", body, { "x-razorpay-signature": "bad" })).status).toBe(401);
        expect((await new Visitor().post("/api/payments/webhook", body)).status).toBe(401);
        expect([await coins(user.id), await coins(other.id)]).toEqual([100, 100]);
    });

    it("does not sell a free plan or something unknown", async () => {
        const user = await signIn();
        expect((await user.post("/api/payments/order", { kind: "PLAN", itemId: "free" })).status).toBe(400);
        expect((await user.post("/api/payments/order", { kind: "COINS", itemId: "x" })).status).toBe(400);
    });
});

describe("paying in person", () => {
    it("records the payment once and extends the plan", async () => {
        const [admin, user] = await Promise.all([signIn(undefined, "ADMIN"), signIn()]);
        const payment = { phone: user.phone, kind: "PLAN", itemId: "shop", months: 1, method: "UPI", reference: crypto.randomUUID() };
        expect((await admin.post("/api/admin/payments", { ...payment, reference: "" })).status).toBe(400);
        expect((await admin.post("/api/admin/payments", payment)).data.amount).toBe(49900);
        expect((await admin.post("/api/admin/payments", payment)).status).toBe(409);
        const first = await db.subscription.findUniqueOrThrow({ where: { userId: user.id } });
        await admin.post("/api/admin/payments", { ...payment, method: "CASH" });
        const second = await db.subscription.findUniqueOrThrow({ where: { userId: user.id } });
        expect((second.endDate.getTime() - first.endDate.getTime()) / 86_400_000).toBeGreaterThan(27);
        expect((await db.paymentOrder.findFirstOrThrow({ where: { userId: user.id } })).recordedBy).toBe(admin.id);
        expect((await admin.post("/api/admin/payments", { ...payment, phone: newPhone(), reference: "z1" })).status).toBe(404);
    });
});

describe("coins", () => {
    it("never go below zero, even with many requests at once", async () => {
        const { owner, shop } = await shopkeeper();
        await db.user.update({ where: { id: owner.id }, data: { coinBalance: 25 } });
        const results = await Promise.all(Array.from({ length: 8 }, () => owner.post(`/api/shops/${shop.id}/write`, { what: "caption", topic: "new almonds" })));
        expect(results.filter((r) => r.status === 200)).toHaveLength(2);
        expect(results.filter((r) => r.status === 402)).toHaveLength(6);
        expect(await coins(owner.id)).toBe(5);
    });

    it("come back when the AI fails or makes up a price", async () => {
        const { owner, shop } = await shopkeeper();
        for (const topic of ["BREAK-AI", "INVENT-PRICE"]) {
            expect((await owner.post(`/api/shops/${shop.id}/write`, { what: "caption", topic })).status).toBe(502);
        }
        expect(await coins(owner.id)).toBe(100);
    });
});

describe("plan limits", () => {
    it("hold for products, shops and autopilot", async () => {
        const { owner, shop, market } = await shopkeeper();
        const list = Array.from({ length: 16 }, (_, i) => `Product ${String.fromCharCode(97 + i)}${String.fromCharCode(97 + i)}`).join("\n");
        expect((await owner.post(`/api/shops/${shop.id}/products`, { list })).status).toBe(402);
        const second = { name: "Second", category: "Other", marketId: market.id };
        expect((await owner.post("/api/shops", second)).status).toBe(402);
        expect((await owner.post(`/api/shops/${shop.id}/autopilot`)).status).toBe(402);
        await givePlan(owner.id, "plus");
        expect((await owner.post(`/api/shops/${shop.id}/products`, { list })).data.added).toBe(16);
        expect((await owner.post("/api/shops", second)).status).toBe(200);
    });
});
