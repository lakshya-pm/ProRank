import { describe, expect, it } from "vitest";
import { auditListing } from "@/lib/audit";
import { priceOrder } from "@/lib/billing";
import { growthPlan, nextTopic, postIsDue, type Activity } from "@/lib/growth";
import type { Listing } from "@/lib/listings";
import { PLANS } from "@/lib/plans";
import { change, grid, readScan, reviewGap } from "@/lib/ranking";

describe("prices", () => {
    const plan = { kind: "PLAN" as const, itemId: "full", currency: "INR" as const };

    it("come from the price list, in the customer's currency", () => {
        expect(priceOrder({ kind: "COINS", itemId: "small", currency: "INR" })).toMatchObject({ amount: 49_900, coins: 500 });
        expect(priceOrder({ ...plan, months: 2 })).toMatchObject({ amount: (65_000 + 2 * 15_000) * 100, setup: 6_500_000, months: 2, coins: 4000 });
        expect(priceOrder({ ...plan, currency: "USD" })).toMatchObject({ amount: (799 + 199) * 100 });
    });
    it("charge setup once, and only the difference when moving up", () => {
        const starterSetup = PLANS.starter.price.INR.setup * 100;
        expect(priceOrder(plan, starterSetup).setup).toBe(3_000_000);
        expect(priceOrder(plan, 6_500_000)).toMatchObject({ setup: 0, amount: 1_500_000 });
        expect(priceOrder({ ...plan, itemId: "starter" }, 6_500_000).setup).toBe(0);
    });
    it("use an agreed total as it is, and count setup as settled", () => {
        expect(priceOrder(plan, 0, 100_000)).toMatchObject({ amount: 100_000, setup: 6_500_000 });
        expect(priceOrder({ ...plan, itemId: "enterprise" }, 0, 5_000_000)).toMatchObject({ amount: 5_000_000, coins: 10_000 });
    });
    it("refuse anything that is not on the list", () => {
        for (const itemId of ["free", "enterprise", "toString", "x"]) expect(() => priceOrder({ ...plan, itemId })).toThrow();
        for (const months of [0, 13, 1.5]) expect(() => priceOrder({ ...plan, months })).toThrow();
        expect(() => priceOrder({ kind: "COINS", itemId: "huge", currency: "INR" })).toThrow();
    });
});

const listing = (placeId: string, fields: Partial<Listing> = {}): Listing => ({
    placeId,
    name: placeId,
    address: "",
    lat: 0,
    lng: 0,
    category: "Dentist",
    categories: ["Dentist", "Orthodontist"],
    rating: 4.5,
    reviews: 50,
    phone: "1",
    website: "https://example.com",
    photos: 12,
    hasHours: true,
    claimed: true,
    ...fields,
});

describe("the rank map", () => {
    it("measures from an even square around the business", () => {
        const points = grid({ lat: 19, lng: 72.8 }, 1000, 5);
        expect(points).toHaveLength(25);
        expect(points[12].lat).toBeCloseTo(19, 9);
        expect(points[12].lng).toBeCloseTo(72.8, 9);
        // The first point is one kilometre north and one kilometre west.
        expect((points[0].lat - 19) * 111_320).toBeCloseTo(1000, 3);
        expect((72.8 - points[0].lng) * 111_320 * Math.cos((19 * Math.PI) / 180)).toBeCloseTo(1000, 3);
    });

    it("reads positions, and counts a missing place as 21", () => {
        const [me, a, b] = [listing("me"), listing("a", { reviews: 200 }), listing("b")];
        const scan = readScan("me", [[me, a], [a, me, b], [a, b], []]);
        expect(scan).toMatchObject({ cells: [1, 2, null, null], found: 2, top3: 2, average: 11.3 });
        expect(scan.you?.placeId).toBe("me");
        expect(scan.rivals[0]).toMatchObject({ placeId: "a", above: 2, seen: 3 });
    });

    it("says what moved, and does not call noise a change", () => {
        const now = { top3: 9, found: 25, average: 5, size: 5 };
        expect(change(now, { ...now, top3: 8 })).toEqual({ better: true, text: "In the top 3 at 1 more place than before" });
        expect(change(now, { ...now, top3: 12 })?.better).toBe(false);
        expect(change(now, { ...now, average: 5.3 })?.better).toBeNull();
        expect(change(now, { ...now, average: 7 })).toEqual({ better: true, text: "Average position up by 2" });
        expect(change(now, undefined)).toBeNull();
        expect(change(now, { ...now, size: 3 })).toBeNull();
    });

    it("compares reviews with the middle one of the three strongest", () => {
        expect(reviewGap(20, [{ reviews: 300 }, { reviews: 90 }, { reviews: 110 }, { reviews: 9999 }])).toEqual({ typical: 110, missing: 90 });
        expect(reviewGap(200, [{ reviews: 90 }])).toEqual({ typical: 90, missing: 0 });
        expect(reviewGap(5, [])).toBeNull();
    });
});

describe("the listing audit", () => {
    it("gives 100 to a complete listing and points at what is missing", () => {
        expect(auditListing(listing("me")).score).toBe(100);
        const { score, checks } = auditListing(listing("me", { phone: null, photos: 2, reviews: 40 }), [{ reviews: 120 }]);
        expect(score).toBe(60);
        expect(checks.filter((c) => !c.done).map((c) => c.id)).toEqual(["phone", "photos", "reviews"]);
        expect(checks.find((c) => c.id === "reviews")?.title).toBe("Reach 120 Google reviews");
    });
});

const shop = { products: [], listing: null, googlePlaceId: null } as unknown as Parameters<typeof growthPlan>[0];
const linked = { ...shop, googlePlaceId: "me", listing: listing("me") } as unknown as Parameters<typeof growthPlan>[0];
const quiet: Activity = { postsLastWeek: 0, unansweredReviews: 0, waitingChats: 0, terms: 0, rivals: [], social: true };

describe("the to-do list", () => {
    it("gives no score to a business that is not linked, and starts with linking it", () => {
        const plan = growthPlan(shop, quiet);
        expect(plan.score).toBeNull();
        expect(plan.tasks.map((t) => t.id)).toEqual(["link"]);
    });
    it("puts waiting customers first", () => {
        const { tasks } = growthPlan(linked, { ...quiet, waitingChats: 2, unansweredReviews: 1 });
        expect(tasks.slice(0, 3).map((t) => t.title)).toEqual(["Answer 2 WhatsApp chats", "Reply to 1 Google review", "Choose a search to rank for"]);
    });
    it("does not ask for posts that the plan does not include", () => {
        expect(growthPlan(linked, { ...quiet, social: false }).tasks.find((t) => t.id === "post")?.done).toBe(true);
    });
});

describe("the topic of the next post", () => {
    const stock = [
        { name: "Teeth cleaning", inStock: true },
        { name: "Root canal", inStock: true },
        { name: "Braces", inStock: false },
    ];
    it("is something not mentioned lately", () => expect(nextTopic(stock, ["Teeth cleaning this week"])).toBe("Root canal"));
    it("goes back to the oldest topic", () => expect(nextTopic(stock, ["Teeth cleaning today", "Root canal last week"])).toBe("Root canal"));
    it("is nothing when nothing is on offer", () => expect(nextTopic([stock[2]], [])).toBeNull());
    it("comes as often as the owner chose", () => {
        const now = new Date("2026-12-23T05:00:00Z");
        const days = (n: number) => new Date(now.getTime() - n * 86_400_000);
        expect(postIsDue(0, null, now)).toBe(false);
        expect(postIsDue(3, null, now)).toBe(true);
        expect(postIsDue(7, days(1), now)).toBe(true);
        expect(postIsDue(3, days(1), now)).toBe(false);
        expect(postIsDue(1, days(7), now)).toBe(true);
    });
});
