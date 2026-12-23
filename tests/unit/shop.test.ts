import { describe, expect, it } from "vitest";
import { priceOrder } from "@/lib/billing";
import { growthPlan, nextTopic, type Activity } from "@/lib/growth";
import { compare, type Place } from "@/lib/places";
import { COIN_PACKS, PLANS } from "@/lib/plans";

describe("prices", () => {
    it("come from the price list", () => {
        expect(priceOrder({ kind: "COINS", itemId: "value" })).toMatchObject({ amount: COIN_PACKS[1].price * 100, coins: 1500 });
        expect(priceOrder({ kind: "PLAN", itemId: "shop", months: 12 })).toMatchObject({ amount: PLANS.shop.yearly * 100, months: 12, coins: 6000 });
    });
    it("refuse anything that is not on it", () => {
        expect(() => priceOrder({ kind: "PLAN", itemId: "free" })).toThrow();
        expect(() => priceOrder({ kind: "PLAN", itemId: "toString" })).toThrow();
        expect(() => priceOrder({ kind: "COINS", itemId: "huge" })).toThrow();
    });
    it("a year costs less than twelve months", () => {
        for (const id of ["shop", "plus"] as const) expect(PLANS[id].yearly).toBeLessThan(PLANS[id].monthly * 12);
    });
});

const empty = { products: [], hours: null, description: null } as unknown as Parameters<typeof growthPlan>[0];
const product = { name: "Figs", photoUrl: "/api/photos/a" };
const full = {
    whatsapp: "9800000001",
    shopNumber: "12",
    lane: "Main lane",
    photoUrl: "/api/photos/a",
    products: [product, product, product, product, product],
    hours: { mon: ["10:00", "20:00"] },
    description: "Dry fruits and gift boxes for weddings, sold here loose or packed.",
    googlePlaceId: "abc",
} as unknown as Parameters<typeof growthPlan>[0];
const quiet: Activity = { postsLastWeek: 1, unansweredReviews: 0, unreadMessages: 0 };

describe("the to-do list", () => {
    it("scores an empty shop 0 and a complete one 100", () => {
        expect(growthPlan(empty, quiet).score).toBe(0);
        expect(growthPlan(full, quiet).score).toBe(100);
    });
    it("puts waiting buyers first", () => {
        expect(growthPlan(empty, { ...quiet, unreadMessages: 2 }).tasks[0]).toMatchObject({ id: "messages", title: "Answer 2 new messages" });
    });
    it("uses Google details only when they were really looked up", () => {
        expect(growthPlan(full, quiet).tasks.some((t) => t.id === "google-reviews")).toBe(false);
        const place = { id: "abc", name: "", address: "", rating: 4, reviews: 3, mapsUrl: null, hasPhone: true, hasHours: true };
        const plan = growthPlan(full, { ...quiet, place });
        expect(plan.score).toBeLessThan(100);
        expect(plan.tasks[0].id).toBe("google-reviews");
    });
});

describe("the weekly post", () => {
    const stock = [
        { name: "Figs", inStock: true },
        { name: "Almonds", inStock: true },
        { name: "Dates", inStock: false },
    ];
    it("starts with something not written about yet", () => expect(nextTopic(stock, ["Fresh figs are here"])).toBe("Almonds"));
    it("goes back to the oldest topic", () => expect(nextTopic(stock, ["Almonds today", "Figs last week"])).toBe("Figs"));
    it("writes nothing for a shop without stock", () => expect(nextTopic([stock[2]], [])).toBeNull());
});

describe("nearby shops", () => {
    const place = (id: string, rating: number | null, reviews: number): Place => ({ id, name: id, address: "", rating, reviews, mapsUrl: null });
    const you = { ...place("you", 4.2, 20), hasPhone: false, hasHours: true, photos: 9 };

    it("reports the position and the middle shop", () => {
        const result = compare(you, [place("a", 4.8, 100), place("you", 4.2, 20), place("b", 4.4, 10), place("c", null, 50)]);
        expect(result).toMatchObject({ rank: 2, medianReviews: 50, medianRating: 4.6 });
        expect(result.others.map((p) => p.id)).toEqual(["a", "b", "c"]);
        expect(result.notes[0]).toBe("2 of the other 3 shops have more Google reviews than you. You have 20; the middle shop has 50.");
        expect(result.notes).toContain("Your Google listing has no phone number.");
    });
    it("makes no claims about a shop that is not linked", () => {
        expect(compare(null, [place("a", 4.8, 100)])).toMatchObject({ you: null, rank: null, notes: [] });
    });
    it("handles an empty search", () => expect(compare(you, [])).toMatchObject({ others: [], medianReviews: 0, medianRating: null }));
});
