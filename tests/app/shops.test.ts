import crypto from "crypto";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { coins, db, givePlan, newPhone, sent, owner as newOwner, signIn, Visitor } from "./client";
import { secrets } from "./env";

describe("the free check", () => {
    it("finds a business, shows its rank from nine places, and carries over into a new account", async () => {
        const visitor = new Visitor();
        const found = await visitor.post("/api/audit/find", { name: "My Store", area: "Andheri West, Mumbai", country: "IN" });
        const mine = found.data.listings.find((l: { placeId: string }) => l.placeId === "place-mine-00001");
        const { data } = await visitor.post("/api/audit/run", { ticket: mine.ticket, term: "Dentist  Near Me" });
        // First at its own door, and lower at every step away from it.
        expect(data.scan).toMatchObject({ cells: [5, 3, 5, 3, 1, 3, 5, 3, 5], top3: 5, average: 3.7 });
        expect(data.scan.rivals[0].name).toBe("Rival 1");
        expect(data.score).toBeLessThan(100);

        const user = await signIn();
        const added = await user.post("/api/shops", { name: "My Store", category: "Dentist", city: "Mumbai", ticket: mine.ticket, term: "dentist near me" });
        const shop = await db.shop.findUniqueOrThrow({ where: { id: added.data.shop.id }, include: { terms: true } });
        expect(shop).toMatchObject({ googlePlaceId: "place-mine-00001", lat: 19.1364, phone: "+919800000001", terms: [{ text: "dentist near me" }] });
    });

    it("does not accept a listing we did not look up", async () => {
        const visitor = new Visitor();
        expect((await visitor.post("/api/audit/run", { ticket: "eyJhbGciOiJub25lIn0.eyJsaXN0aW5nIjp7fX0.", term: "dentist" })).status).toBe(400);
        const user = await signIn();
        // A sign-in token is signed with the same secret, but it is not a listing.
        expect((await visitor.post("/api/audit/run", { ticket: user.cookies.get("prorank-session"), term: "dentist" })).status).toBe(400);
        const { data } = await visitor.post("/api/audit/find", { name: "My Store", area: "Mumbai", country: "IN" });
        const intruder = new Visitor();
        intruder.cookies.set("prorank-session", data.listings[0].ticket);
        expect((await intruder.post("/api/shops", { name: "x1", category: "x1" })).status).toBe(401);
    });

    it("has a daily limit for each visitor", async () => {
        const visitor = new Visitor();
        const { data } = await visitor.post("/api/audit/find", { name: "My Store", area: "Mumbai", country: "IN" });
        const run = () => visitor.post("/api/audit/run", { ticket: data.listings[0].ticket, term: "dentist" });
        expect((await Promise.all([run(), run(), run(), run()])).map((r) => r.status).sort()).toEqual([200, 200, 200, 429]);
    });
});

describe("ranking", () => {
    it("checks 25 places, keeps the result and says what changed", async () => {
        const { owner, shop } = await newOwner();
        const term = "dentist near me";
        expect((await owner.post(`/api/shops/${shop.id}/scan`, { term })).status).toBe(404);
        await owner.post(`/api/shops/${shop.id}/terms`, { text: " Dentist near  me " });
        expect((await owner.post(`/api/shops/${shop.id}/scan`, { term })).status).toBe(200);
        expect(await coins(owner.id)).toBe(90);
        const scan = await db.rankScan.findFirstOrThrow({ where: { shopId: shop.id } });
        expect(scan).toMatchObject({ size: 5, radius: 1000, top3: 13, found: 25, rating: 4.1, reviews: 12 });
        expect((scan.cells as number[])[12]).toBe(1);

        await db.rankScan.create({ data: { ...scan, id: undefined, cells: scan.cells!, rivals: scan.rivals!, top3: 9, createdAt: new Date(Date.now() - 7 * 86_400_000) } });
        const { html } = await owner.page("/dashboard/ranking");
        expect(html).toContain("In the top 3 at 4 more places than before");
        expect(html).toContain("Rival 1");
        expect((await owner.page("/dashboard")).html).toContain("Top 3 at");
        await owner.delete(`/api/shops/${shop.id}/terms`, { text: term });
        expect(await db.rankScan.count({ where: { shopId: shop.id } })).toBe(0);
    });

    it("shows a business nobody finds as not found, and gives coins back when the lookup fails", async () => {
        const { owner, shop } = await newOwner();
        await owner.post(`/api/shops/${shop.id}/terms`, { text: "broken search" });
        expect((await owner.post(`/api/shops/${shop.id}/scan`, { term: "broken search" })).status).toBe(502);
        expect(await coins(owner.id)).toBe(100);
        await owner.delete(`/api/shops/${shop.id}/terms`, { text: "broken search" });
        await owner.post(`/api/shops/${shop.id}/terms`, { text: "nothing here" });
        await owner.post(`/api/shops/${shop.id}/scan`, { term: "nothing here" });
        expect(await db.rankScan.findFirstOrThrow({ where: { shopId: shop.id } })).toMatchObject({ found: 0, top3: 0, average: 21, reviews: null });
    });

    it("suggests searches that are not tracked yet", async () => {
        const { owner, shop } = await newOwner();
        await owner.post(`/api/shops/${shop.id}/terms`, { text: "dentist near me" });
        expect((await owner.post(`/api/shops/${shop.id}/write`, { what: "terms" })).data.terms).toEqual(["root canal andheri"]);
    });

    it("starts again when another listing is linked", async () => {
        const { owner, shop } = await newOwner();
        await owner.post(`/api/shops/${shop.id}/terms`, { text: "dentist" });
        await owner.post(`/api/shops/${shop.id}/scan`, { term: "dentist" });
        const found = await owner.call("GET", `/api/shops/${shop.id}/google?q=Rival`);
        const rival = found.data.listings.find((l: { placeId: string }) => l.placeId === "place-rival-0");
        await owner.post(`/api/shops/${shop.id}/google`, { ticket: rival.ticket });
        expect(await db.rankScan.count({ where: { shopId: shop.id } })).toBe(0);
    });
});

/** A WhatsApp message as Meta delivers it. */
const whatsapp = (phoneId: string, from: string, text: string | null, id = crypto.randomUUID()) => {
    const message = { id, from, ...(text === null ? { type: "audio" } : { text: { body: text } }) };
    const body = JSON.stringify({ entry: [{ changes: [{ value: { metadata: { phone_number_id: phoneId }, contacts: [{ profile: { name: "Asha" } }], messages: [message] } }] }] });
    const signature = `sha256=${crypto.createHmac("sha256", secrets.META_APP_SECRET).update(body).digest("hex")}`;
    return { body, send: (sign = signature) => new Visitor().post("/api/whatsapp/webhook", body, { "x-hub-signature-256": sign }) };
};
const textsTo = async (customer: string) =>
    (await sent((s) => s.path.endsWith("/messages") && s.body.includes(`"${customer}"`))).map((s) => ({ from: s.path.split("/")[2], ...JSON.parse(s.body) }));

describe("the WhatsApp assistant", () => {
    const connect = async (plan = "full") => {
        const [{ owner, shop }, admin] = await Promise.all([newOwner(), signIn(undefined, "ADMIN")]);
        await Promise.all([givePlan(owner.id, plan), owner.post(`/api/shops/${shop.id}/products`, { name: "Figs", price: 1400, unit: "kg" })]);
        const phoneId = String(crypto.randomInt(1e9, 1e10));
        expect((await admin.post(`/api/shops/${shop.id}/whatsapp`, { phoneId, token: "number-token" })).status).toBe(200);
        return { owner, shop, admin, phoneId, customer: `91${newPhone()}` };
    };
    const chat = (shopId: string) => db.conversation.findFirstOrThrow({ where: { shopId }, include: { lines: { orderBy: { createdAt: "asc" } } } });

    it("answers a customer from the catalogue, on the business's own number", async () => {
        const { shop, phoneId, customer } = await connect();
        expect((await db.shop.findUniqueOrThrow({ where: { id: shop.id } })).waToken).not.toContain("number-token");
        await whatsapp(phoneId, customer, "Figs price?").send();
        expect(await textsTo(customer)).toEqual([expect.objectContaining({ from: phoneId, to: customer, text: { body: "Figs are ₹1,400 per kg." } })]);
        expect(await chat(shop.id)).toMatchObject({ name: "Asha", needsOwner: false, lines: [{ from: "CUSTOMER" }, { from: "AI" }] });
    });

    it("never passes on a price that is not in the catalogue", async () => {
        const { shop, phoneId, customer } = await connect();
        await whatsapp(phoneId, customer, "INVENT-PRICE").send();
        const [reply] = await textsTo(customer);
        expect(reply.text.body).toBe("Let me check this with the shop. They will reply to you here.");
        expect(await chat(shop.id)).toMatchObject({ needsOwner: true });
    });

    it("hands customers who are ready to buy to the owner, stays quiet, and comes back when asked", async () => {
        const { owner, shop, phoneId, customer } = await connect();
        await whatsapp(phoneId, customer, "I want to book tomorrow").send();
        const c = await chat(shop.id);
        expect(c).toMatchObject({ needsOwner: true, isLead: true, reason: "Wants to book" });
        expect((await owner.page("/dashboard/whatsapp")).html).toContain("Wants to buy");
        await whatsapp(phoneId, customer, "Hello?").send();
        expect(await textsTo(customer)).toHaveLength(1);

        expect((await owner.post(`/api/conversations/${c.id}`, { action: "reply", text: "Yes, 11 am works." })).status).toBe(200);
        expect((await textsTo(customer)).at(-1)).toMatchObject({ from: phoneId, text: { body: "Yes, 11 am works." } });
        await owner.post(`/api/conversations/${c.id}`, { action: "handback" });
        await whatsapp(phoneId, customer, "Figs price?").send();
        expect(await textsTo(customer)).toHaveLength(3);
    });

    it("does not write to customers after WhatsApp's 24 hours", async () => {
        const { owner, shop, phoneId, customer } = await connect();
        await whatsapp(phoneId, customer, "Figs price?").send();
        const c = await chat(shop.id);
        await db.conversation.update({ where: { id: c.id }, data: { customerAt: new Date(Date.now() - 25 * 3_600_000) } });
        expect((await owner.post(`/api/conversations/${c.id}`, { action: "reply", text: "Hi" })).status).toBe(409);
        expect(await textsTo(customer)).toHaveLength(1);
    });

    it("keeps the chat but does not answer on a plan without it", async () => {
        const { shop, phoneId, customer } = await connect("starter");
        await whatsapp(phoneId, customer, "Figs price?").send();
        expect(await textsTo(customer)).toHaveLength(0);
        expect(await chat(shop.id)).toMatchObject({ needsOwner: true, lines: [{ text: "Figs price?" }] });
    });

    it("listens to Meta only, once for each message", async () => {
        const { phoneId, customer } = await connect();
        const message = whatsapp(phoneId, customer, "Figs price?");
        expect((await message.send("sha256=bad")).status).toBe(401);
        await Promise.all([message.send(), message.send(), message.send()]);
        expect(await textsTo(customer)).toHaveLength(1);
        await whatsapp("999999999", customer, "Is anyone there?").send();
        expect(await textsTo(customer)).toHaveLength(1);
    });

    it("can be tried without sending anything", async () => {
        const { owner, shop } = await newOwner();
        await owner.post(`/api/shops/${shop.id}/products`, { name: "Figs", price: 1400, unit: "kg" });
        const { data } = await owner.post(`/api/shops/${shop.id}/agent`, { message: "any discount?", history: [] });
        expect(data.answer).toMatchObject({ handoff: true, reason: "Asked for a discount", isLead: false });
        expect(await db.conversation.count({ where: { shopId: shop.id } })).toBe(0);
    });

    it("answers the owner on ProRank's own number", async () => {
        const { owner, shop } = await newOwner();
        await owner.post(`/api/shops/${shop.id}/terms`, { text: "dentist near me" });
        await owner.post(`/api/shops/${shop.id}/scan`, { term: "dentist near me" });
        await whatsapp("1", `91${owner.phone}`, "rank").send();
        const [reply] = await textsTo(`91${owner.phone}`);
        expect(reply).toMatchObject({ from: "1" });
        expect(reply.text.body).toContain("in the top 3 at 13 of 25 places");
    });
});

describe("the QR page", () => {
    it("is the same for every customer and never asks for a rating", async () => {
        const { shop } = await newOwner();
        const { html } = await new Visitor().page(`/r/${shop.code}`);
        expect(html).toContain("https://search.google.com/local/writereview?placeid=place-mine-00001");
        expect(html).toContain("<textarea");
        expect(html).not.toMatch(/type="radio"|rate us|how many stars/i);
    });

    it("sends a private note only to the business, with a limit", async () => {
        const [{ owner, shop }, other] = await Promise.all([newOwner(), newOwner()]);
        const visitor = new Visitor();
        const note = { shop: shop.id, message: "The queue was too long today" };
        expect((await visitor.post("/api/messages", note)).status).toBe(200);
        expect((await owner.page("/dashboard/reviews")).html).toContain("The queue was too long today");
        expect((await other.owner.page("/dashboard/reviews")).html).not.toContain("The queue was too long today");
        const more = await Promise.all(Array.from({ length: 8 }, () => visitor.post("/api/messages", note)));
        expect(more.some((r) => r.status === 429)).toBe(true);
    });

    it("shows text from owners as text, and closes when the business is paused", async () => {
        const [{ shop }, admin] = await Promise.all([newOwner({ name: "<script>alert(1)</script>" }), signIn(undefined, "ADMIN")]);
        expect((await new Visitor().page(`/r/${shop.code}`)).html).not.toContain("<script>alert(1)");
        await admin.patch(`/api/admin/shops/${shop.id}`, { isActive: false });
        expect((await new Visitor().page(`/r/${shop.code}`)).status).toBe(404);
    });

    it("counts visits from other people only", async () => {
        const { owner, shop } = await newOwner();
        const event = { shop: shop.id, type: "QR_SCAN" };
        await owner.post("/api/track", event);
        await new Visitor().post("/api/track", event, { "user-agent": "Googlebot" });
        const visitor = new Visitor();
        for (let i = 0; i < 9; i++) await visitor.post("/api/track", event);
        await new Visitor().post("/api/track", event);
        expect((await db.shopEvent.findFirstOrThrow({ where: { shopId: shop.id } })).count).toBe(6);
    });
});

describe("photos", () => {
    const form = (data: Buffer) => {
        const f = new FormData();
        f.set("file", new Blob([new Uint8Array(data)]), "photo.jpg");
        return f;
    };

    it("are made smaller and lose their location", async () => {
        const { owner, shop } = await newOwner();
        const original = await sharp({ create: { width: 2400, height: 1200, channels: 3, background: "#cc8844" } })
            .jpeg()
            .withExif({ IFD0: { Copyright: "secret-place" } })
            .toBuffer();
        const { data } = await owner.post("/api/photos", form(original));
        const saved = await new Visitor().fetch(data.url);
        const bytes = Buffer.from(await saved.arrayBuffer());
        expect(saved.headers.get("content-type")).toBe("image/jpeg");
        expect(await sharp(bytes).metadata()).toMatchObject({ width: 1200, height: 600, format: "jpeg" });
        expect((await sharp(bytes).metadata()).exif).toBeUndefined();
        expect((await owner.patch(`/api/shops/${shop.id}`, { photoUrl: data.url })).status).toBe(200);
    });

    it("have to be photos, and uploaded here", async () => {
        const { owner, shop } = await newOwner();
        expect((await owner.post("/api/photos", form(Buffer.from("<svg onload='x'/>")))).status).toBe(400);
        expect((await owner.patch(`/api/shops/${shop.id}`, { photoUrl: "https://example.com/a.jpg" })).status).toBe(400);
        expect((await new Visitor().post("/api/photos", form(Buffer.from("x")))).status).toBe(401);
    });
});

describe("Google", () => {
    it("runs the whole autopilot: connect, read reviews, draft, send, post", async () => {
        const { owner, shop } = await newOwner({ autoReply: true, autoPost: true });
        await Promise.all([
            givePlan(owner.id),
            owner.post(`/api/shops/${shop.id}/products`, { name: "Figs" }),
            owner.post(`/api/shops/${shop.id}/terms`, { text: "dentist near me" }),
        ]);

        // An answer that was not asked for is refused.
        expect((await owner.page("/api/auth/google/callback?code=x&state=made-up")).location).toContain("result=expired");
        const start = await owner.page("/api/auth/google");
        const state = new URL(start.location!).searchParams.get("state");
        expect((await owner.page(`/api/auth/google/callback?code=x&state=${state}`)).location).toContain("result=connected");
        const platform = await db.platform.findFirstOrThrow({ where: { userId: owner.id }, include: { locations: true } });
        expect(platform.accessToken).not.toContain("google-access");
        await owner.post(`/api/shops/${shop.id}/google`, { locationId: platform.locations[0].id });

        const { data } = await owner.post(`/api/shops/${shop.id}/autopilot`);
        const steps = Object.fromEntries(data.steps.map((s: { title: string; status: string }) => [s.title, s.status]));
        expect(steps).toEqual({
            "Checked “dentist near me”": "completed",
            "Checked Google reviews": "completed",
            "5-star review from Asha": "completed",
            // An unhappy customer always waits for the owner.
            "2-star review from Ravi": "waiting",
            "Post about Figs": "completed",
        });
        expect((await owner.post(`/api/shops/${shop.id}/autopilot`)).status).toBe(429);

        const upset = await db.review.findFirstOrThrow({ where: { locationId: platform.locations[0].id, rating: 2 } });
        expect(upset).toMatchObject({ reply: null });
        expect((await sent((s) => s.path.includes("/reviews/upset/reply"))).length).toBe(0);
        await owner.post(`/api/reviews/${upset.id}`, { action: "send", reply: "Sorry about the wait, Ravi." });
        const [reply] = await sent((s) => s.path.includes("/reviews/upset/reply"));
        expect(reply).toMatchObject({ method: "PUT", path: "/google/accounts/1/locations/2/reviews/upset/reply" });
        expect(reply.headers.authorization).toBe("Bearer google-access");
        const [post] = await sent((s) => s.path === "/google/accounts/1/locations/2/localPosts");
        expect(JSON.parse(post.body).summary).toContain("Fresh stock");

        // Profile and results come straight from Google.
        const profile = await owner.page("/dashboard/profile");
        expect(profile.html).toContain("An old description");
        await owner.patch(`/api/shops/${shop.id}/profile`, { phone: "98000 00005", hours: { mon: ["10:00", "20:30"], sun: null } });
        const [edit] = await sent((s) => s.method === "PATCH" && s.path.startsWith("/google/locations/2"));
        expect(edit.path).toContain("updateMask=phoneNumbers.primaryPhone,regularHours");
        expect(JSON.parse(edit.body)).toEqual({
            phoneNumbers: { primaryPhone: "+919800000005" },
            regularHours: { periods: [{ openDay: "MONDAY", openTime: { hours: 10, minutes: 0 }, closeDay: "MONDAY", closeTime: { hours: 20, minutes: 30 } }] },
        });
        const results = (await owner.page("/dashboard/results")).html;
        for (const text of ["37", "512", "dentist andheri", "340", "fewer than"]) expect(results).toContain(text);

        // Google content that was not refreshed for four weeks is deleted.
        await db.review.update({ where: { id: upset.id }, data: { syncedAt: new Date(Date.now() - 29 * 86_400_000) } });
        await new Visitor().call("GET", "/api/cron/daily", undefined, { authorization: `Bearer ${secrets.CRON_SECRET}` });
        expect(await db.review.findUnique({ where: { id: upset.id } })).toBeNull();
    });
});

describe("posts", () => {
    it("say so when nothing is connected, instead of pretending", async () => {
        const { owner, shop } = await newOwner();
        const { data } = await owner.post(`/api/shops/${shop.id}/posts`, { caption: "New figs", platforms: ["FACEBOOK"] });
        await owner.post(`/api/posts/${data.id}`);
        expect(await db.post.findUnique({ where: { id: data.id } })).toMatchObject({ status: "FAILED", postedAt: null, error: "Facebook is not connected" });
    });
});

describe("calls from outside", () => {
    it("runs the daily job only with its secret", async () => {
        expect((await new Visitor().call("GET", "/api/cron/daily")).status).toBe(401);
        expect((await new Visitor().call("GET", "/api/cron/daily", undefined, { authorization: "Bearer wrong" })).status).toBe(401);
        expect((await new Visitor().call("GET", "/api/cron/daily", undefined, { authorization: `Bearer ${secrets.CRON_SECRET}` })).status).toBe(200);
    });

    it("turns an approved applicant into a partner", async () => {
        const [admin, phone] = [await signIn(undefined, "ADMIN"), newPhone()];
        await new Visitor().post("/api/partners", { name: "Meera", phone, city: "Pune" });
        const application = await db.franchiseApplication.findFirstOrThrow({ where: { phone } });
        await admin.patch(`/api/admin/applications/${application.id}`, { status: "APPROVED" });
        expect((await (await signIn(phone)).page("/dashboard/locations")).status).toBe(200);
    });
});
