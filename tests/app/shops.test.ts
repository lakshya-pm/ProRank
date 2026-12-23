import crypto from "crypto";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { coins, db, givePlan, newPhone, sent, shopkeeper, signIn, Visitor } from "./client";
import { secrets } from "./env";

describe("from sign-up to live", () => {
    it("lists a shop only after an admin has checked it", async () => {
        const [admin, { owner, shop, market }] = await Promise.all([signIn(undefined, "ADMIN"), shopkeeper({ name: "Quiet Corner" })]);
        await db.shop.update({ where: { id: shop.id }, data: { status: "DRAFT" } });
        const path = `/m/${market.slug}/${shop.slug}`;
        const visitor = new Visitor();
        expect((await visitor.page(path)).status).toBe(404);
        expect((await owner.page(path)).status).toBe(200);
        expect((await visitor.page(`/m/${market.slug}`)).html).not.toContain("Quiet Corner");

        await owner.post(`/api/shops/${shop.id}/products`, { list: "Kashmiri saffron 350/gram\nFigs 1400/kg" });
        expect((await owner.post(`/api/shops/${shop.id}/submit`)).status).toBe(200);
        expect((await admin.page("/dashboard/admin")).html).toContain("Quiet Corner");
        await admin.patch(`/api/admin/shops/${shop.id}`, { status: "LIVE", visited: true });

        expect((await visitor.page(path)).html).toContain("Kashmiri saffron");
        expect((await visitor.page(`/m/${market.slug}?q=saffron`)).html).toContain("Quiet Corner");
        expect((await visitor.page(`/m/${market.slug}?q=umbrella`)).html).not.toContain("Quiet Corner");
        expect((await visitor.page("/sitemap.xml")).html).toContain(path);
        expect((await owner.page("/dashboard/numbers")).html).toContain("saffron");
    });

    it("asks for a way to reach and find the shop first", async () => {
        const { owner, shop } = await shopkeeper();
        await owner.patch(`/api/shops/${shop.id}`, { whatsapp: "", lane: "" });
        await db.shop.update({ where: { id: shop.id }, data: { status: "DRAFT" } });
        expect((await owner.post(`/api/shops/${shop.id}/submit`)).status).toBe(400);
    });

    it("never lists example shops on the real site", async () => {
        const { shop, market } = await shopkeeper({ name: "Pretend Store" });
        await db.shop.update({ where: { id: shop.id }, data: { isExample: true } });
        expect((await new Visitor().page(`/m/${market.slug}`)).html).not.toContain("Pretend Store");
    });

    it("shows text from shopkeepers as text", async () => {
        const { shop, market } = await shopkeeper({ name: "<script>alert(1)</script>", description: "</script><img src=x onerror=alert(2)>" });
        const { html } = await new Visitor().page(`/m/${market.slug}/${shop.slug}`);
        expect(html).not.toContain("<script>alert(1)");
        expect(html).not.toContain("<img src=x");
    });
});

describe("the QR page", () => {
    it("is the same for every customer and never asks for a rating", async () => {
        const { shop } = await shopkeeper();
        await db.shop.update({ where: { id: shop.id }, data: { googlePlaceId: "place-mine-00001" } });
        const { html } = await new Visitor().page(`/r/${shop.code}`);
        expect(html).toContain("https://search.google.com/local/writereview?placeid=place-mine-00001");
        expect(html).toContain("<textarea");
        expect(html).not.toMatch(/type="radio"|rate us|how many stars/i);
    });

    it("sends a private note only to the shop, with a limit", async () => {
        const [{ owner, shop }, other] = await Promise.all([shopkeeper(), shopkeeper()]);
        const visitor = new Visitor();
        const note = { shop: shop.id, kind: "FEEDBACK", message: "The queue was too long today" };
        expect((await visitor.post("/api/messages", note)).status).toBe(200);
        expect((await visitor.post("/api/messages", { ...note, kind: "ENQUIRY" })).status).toBe(400);
        expect((await owner.page("/dashboard/messages")).html).toContain("The queue was too long today");
        expect((await other.owner.page("/dashboard/messages")).html).not.toContain("The queue was too long today");
        const more = await Promise.all(Array.from({ length: 8 }, () => visitor.post("/api/messages", note)));
        expect(more.some((r) => r.status === 429)).toBe(true);
    });

    it("counts visits from other people only", async () => {
        const { owner, shop } = await shopkeeper();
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
        const { owner, shop, market } = await shopkeeper();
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
        expect((await new Visitor().page(`/m/${market.slug}/${shop.slug}`)).html).toContain(data.url);
    });

    it("have to be photos, and uploaded here", async () => {
        const { owner, shop } = await shopkeeper();
        expect((await owner.post("/api/photos", form(Buffer.from("<svg onload='x'/>")))).status).toBe(400);
        expect((await owner.patch(`/api/shops/${shop.id}`, { photoUrl: "https://example.com/a.jpg" })).status).toBe(400);
        expect((await new Visitor().post("/api/photos", form(Buffer.from("x")))).status).toBe(401);
    });
});

describe("Google", () => {
    it("compares with real shops from Maps, for 10 coins", async () => {
        const { owner, shop } = await shopkeeper();
        const found = await owner.call("GET", `/api/shops/${shop.id}/google?q=My%20Store`);
        await owner.post(`/api/shops/${shop.id}/google`, { placeId: found.data.places[1].id });
        const { data } = await owner.post(`/api/shops/${shop.id}/nearby`);
        expect(data).toMatchObject({ rank: 2, others: [{ name: "Rival Store", reviews: 210 }] });
        expect(await coins(owner.id)).toBe(90);
        // Google does not allow ratings to be stored.
        expect(JSON.stringify(await db.shop.findUnique({ where: { id: shop.id } }))).not.toContain("Rival");
    });

    it("runs the whole autopilot: connect, read reviews, draft, send, post", async () => {
        const { owner, shop } = await shopkeeper({ autoReply: true, autoPost: true });
        await Promise.all([givePlan(owner.id), owner.post(`/api/shops/${shop.id}/products`, { name: "Figs" })]);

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
    });
});

describe("posts", () => {
    it("say so when nothing is connected, instead of pretending", async () => {
        const { owner, shop } = await shopkeeper();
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

    it("answers WhatsApp messages from Meta only, once each", async () => {
        const { owner, shop } = await shopkeeper();
        await db.shopEvent.create({ data: { shopId: shop.id, type: "PAGE_VIEW", day: new Date(new Date().toISOString().slice(0, 10)), count: 42 } });
        const body = JSON.stringify({ entry: [{ changes: [{ value: { messages: [{ id: crypto.randomUUID(), from: `91${owner.phone}`, text: { body: "stats" } }] } }] }] });
        const signature = `sha256=${crypto.createHmac("sha256", secrets.META_APP_SECRET).update(body).digest("hex")}`;
        expect((await new Visitor().post("/api/whatsapp/webhook", body)).status).toBe(401);
        for (let i = 0; i < 2; i++) await new Visitor().post("/api/whatsapp/webhook", body, { "x-hub-signature-256": signature });
        const replies = await sent((s) => s.path === "/graph/1/messages" && s.body.includes(`91${owner.phone}`));
        expect(replies).toHaveLength(1);
        expect(JSON.parse(replies[0].body).text.body).toContain("42 page views");
    });

    it("turns an approved applicant into a partner", async () => {
        const [admin, phone] = [await signIn(undefined, "ADMIN"), newPhone()];
        await new Visitor().post("/api/partners", { name: "Meera", phone, city: "Pune" });
        const application = await db.franchiseApplication.findFirstOrThrow({ where: { phone } });
        await admin.patch(`/api/admin/applications/${application.id}`, { status: "APPROVED" });
        expect((await (await signIn(phone)).page("/dashboard/partner")).status).toBe(200);
    });
});
