import { describe, expect, it } from "vitest";
import { codeFor, coins, db, newPhone, owner as newOwner, signIn, Visitor } from "./client";

describe("signing in", () => {
    it("works once with the code that was sent, and gives the welcome coins once", async () => {
        const user = await signIn();
        expect(await coins(user.id)).toBe(100);
        const code = await codeFor(user.phone);
        expect((await new Visitor().post("/api/auth/verify", { phone: user.phone, code })).status).toBe(401);
        await db.user.update({ where: { id: user.id }, data: { coinBalance: 7 } });
        await signIn(user.phone);
        expect(await coins(user.id)).toBe(7);
    });

    it("refuses common codes and stops after five wrong tries", async () => {
        const phone = newPhone();
        const visitor = new Visitor();
        await visitor.post("/api/auth/send-code", { phone });
        const real = await codeFor(phone);
        expect((await visitor.post("/api/auth/verify", { phone, code: "1234" })).status).toBe(400);
        const wrong = ["123400", "000000", "123456", "111111", "999999"].map((c) => (c === real ? "222222" : c));
        for (const code of wrong) expect((await visitor.post("/api/auth/verify", { phone, code })).status).toBe(401);
        expect((await visitor.post("/api/auth/verify", { phone, code: real })).status).toBe(401);
        expect(visitor.cookies.size).toBe(0);
    });

    it("does not count more tries when they come together", async () => {
        const phone = newPhone();
        const visitor = new Visitor();
        await visitor.post("/api/auth/send-code", { phone });
        await Promise.all(Array.from({ length: 20 }, (_, i) => visitor.post("/api/auth/verify", { phone, code: String(300000 + i) })));
        expect((await db.otp.findFirstOrThrow({ where: { phone } })).attempts).toBe(5);
    });

    it("limits how many codes one number gets, and never stores the code", async () => {
        const phone = newPhone();
        for (let i = 0; i < 5; i++) expect((await new Visitor().post("/api/auth/send-code", { phone })).status).toBe(200);
        expect((await new Visitor().post("/api/auth/send-code", { phone })).status).toBe(429);
        const stored = await db.otp.findMany({ where: { phone } });
        expect(stored.map((o) => o.code)).not.toContain(await codeFor(phone));
    });

    it("sends visitors without a session to sign in", async () => {
        expect(await new Visitor().page("/dashboard")).toMatchObject({ status: 307, location: "/login" });
        expect((await new Visitor().post("/api/shops", {})).status).toBe(401);
        const forged = new Visitor();
        forged.cookies.set("prorank-session", "eyJhbGciOiJub25lIn0.eyJzdWIiOiIxIn0.");
        expect((await forged.post("/api/shops", {})).status).toBe(401);
    });

    it("can end every session at once", async () => {
        const first = await signIn();
        const second = await signIn(first.phone);
        await first.post("/api/auth/logout", { everywhere: true });
        expect((await second.patch("/api/account", { name: "Asha" })).status).toBe(401);
    });

    it("refuses requests sent from another website", async () => {
        const user = await signIn();
        expect((await user.post("/api/auth/logout", {}, { origin: "https://example.com" })).status).toBe(403);
    });
});

describe("the account page", () => {
    it("changes a number only after its code, and never to someone else's", async () => {
        const [user, other] = await Promise.all([signIn(), signIn()]);
        const phone = newPhone();
        await user.post("/api/account/contact", { phone });
        expect((await user.post("/api/account/contact", { phone, code: "000001" })).status).toBe(401);
        expect((await user.post("/api/account/contact", { phone, code: await codeFor(phone) })).data.saved).toBe(true);
        await user.post("/api/account/contact", { phone: other.phone });
        expect((await user.post("/api/account/contact", { phone: other.phone, code: await codeFor(other.phone) })).status).toBe(409);
    });

    it("lets the owner take their data with them, without keys", async () => {
        const { owner, shop } = await newOwner();
        await db.shop.update({ where: { id: shop.id }, data: { waPhoneId: `id-${shop.id}`, waToken: "secret-token", conversations: { create: { customer: "919800000003", customerAt: new Date(), lines: { create: { from: "CUSTOMER", text: "Are you open?" } } } } } });
        const res = await owner.fetch("/api/account/export");
        expect(res.headers.get("content-disposition")).toContain("prorank-data.json");
        const text = await res.text();
        expect(text).toContain("Are you open?");
        expect(text).not.toMatch(/secret-token|waToken|waPhoneId|accessToken/);
        expect((await new Visitor().fetch("/api/account/export")).status).toBe(401);
    });

    it("deletes the shop and personal details", async () => {
        const { owner, shop } = await newOwner();
        expect((await owner.delete("/api/account", { confirm: "yes" })).status).toBe(400);
        expect((await owner.delete("/api/account", { confirm: "DELETE" })).status).toBe(200);
        expect(await db.shop.findUnique({ where: { id: shop.id } })).toBeNull();
        expect(await db.user.findUnique({ where: { phone: owner.phone } })).toBeNull();
        expect((await owner.patch("/api/account", { name: "x" })).status).toBe(401);
    });
});

describe("who may do what", () => {
    it("keeps one owner out of another's business", async () => {
        const [{ shop }, stranger] = await Promise.all([newOwner(), signIn()]);
        const product = await db.product.create({ data: { shopId: shop.id, name: "Figs" } });
        const post = await db.post.create({ data: { shopId: shop.id, userId: shop.ownerId, caption: "Hello", mode: "MANUAL", status: "DRAFT" } });
        const chat = await db.conversation.create({ data: { shopId: shop.id, customer: "919800000002", customerAt: new Date() } });
        const answers = await Promise.all([
            stranger.patch(`/api/shops/${shop.id}`, { name: "Taken over" }),
            stranger.post(`/api/shops/${shop.id}/products`, { name: "Dates" }),
            stranger.post(`/api/shops/${shop.id}/chat`, { message: "messages" }),
            stranger.post(`/api/shops/${shop.id}/write`, { what: "description" }),
            stranger.post(`/api/shops/${shop.id}/autopilot`),
            stranger.post(`/api/shops/${shop.id}/terms`, { text: "dentist near me" }),
            stranger.delete(`/api/shops/${shop.id}/terms`, { text: "dentist near me" }),
            stranger.post(`/api/shops/${shop.id}/scan`, { term: "dentist near me" }),
            stranger.patch(`/api/shops/${shop.id}/profile`, { phone: "9800000001" }),
            stranger.post(`/api/shops/${shop.id}/agent`, { message: "hello", history: [] }),
            stranger.call("GET", `/api/shops/${shop.id}/google`),
            stranger.post(`/api/conversations/${chat.id}`, { action: "read" }),
            stranger.post(`/api/conversations/${chat.id}`, { action: "reply", text: "hello" }),
            stranger.patch(`/api/shops/${shop.id}/messages`),
            stranger.patch(`/api/products/${product.id}`, { name: "x2" }),
            stranger.delete(`/api/products/${product.id}`),
            stranger.post(`/api/posts/${post.id}`),
            stranger.delete(`/api/posts/${post.id}`),
        ]);
        expect(answers.map((a) => a.status)).toEqual(answers.map(() => 404));
        stranger.cookies.set("prorank-shop", shop.id);
        expect(await stranger.page("/dashboard")).toMatchObject({ location: "/dashboard/new" });
    });

    it("keeps admin work to admins", async () => {
        const { owner, shop } = await newOwner();
        expect((await owner.patch(`/api/admin/shops/${shop.id}`, { isActive: false })).status).toBe(403);
        expect((await owner.post("/api/admin/payments", { phone: owner.phone, kind: "PLAN", itemId: "full", method: "CASH" })).status).toBe(403);
        expect((await owner.post(`/api/shops/${shop.id}/whatsapp`, { phoneId: "123456" })).status).toBe(403);
        expect((await owner.page("/dashboard/admin")).status).toBe(404);
        // Fields an owner must not set are ignored.
        await owner.patch(`/api/shops/${shop.id}`, { isActive: false, waPhoneId: "9", googlePlaceId: "other", ownerId: "x", name: "Still mine" });
        expect(await db.shop.findUnique({ where: { id: shop.id } })).toMatchObject({ isActive: true, waPhoneId: null, googlePlaceId: "place-mine-00001", ownerId: owner.id, name: "Still mine" });
    });

    it("lets a partner add a business for a new number, but not take over an existing account", async () => {
        const [partner, { owner }] = await Promise.all([signIn(undefined, "FRANCHISE"), newOwner()]);
        const phone = newPhone();
        const fields = { name: "Added Store", category: "Footwear", city: "Pune" };
        const added = await partner.post("/api/shops", { ...fields, ownerPhone: phone });
        expect((await partner.patch(`/api/shops/${added.data.shop.id}`, { address: "Lane 2" })).status).toBe(200);
        expect((await partner.page("/dashboard/locations")).html).toContain("Added Store");
        expect((await partner.post("/api/shops", { ...fields, ownerPhone: owner.phone })).status).toBe(409);
        expect((await owner.post("/api/shops", { ...fields, ownerPhone: newPhone() })).status).toBe(403);
        expect((await (await signIn(phone)).page("/dashboard")).html).toContain("Added Store");
    });
});
