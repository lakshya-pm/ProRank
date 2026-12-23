import { describe, expect, it } from "vitest";
import { inventedNumbers } from "@/lib/ai";
import { readIntent } from "@/lib/assistant";
import { openNow, type Hours } from "@/lib/categories";
import { parseProductList, shopFields } from "@/lib/schemas";
import { decryptSecret, encryptSecret, safeEqual } from "@/lib/secrets";
import { googleLink, newShopCode, reviewLink } from "@/lib/shops";
import { indiaDay, indianMobile, slugify } from "@/lib/utils";

describe("price lists", () => {
    it.each([
        ["Almonds 900/kg", "Almonds", 90000, "kg"],
        ["Kaju - ₹1,100 per kg", "Kaju", 110000, "kg"],
        ["• Cake box: Rs. 14.50 / piece", "Cake box", 1450, "piece"],
        ["1. Rose attar 250/-", "Rose attar", 25000, null],
        ["बादाम ₹900/किलो", "बादाम", 90000, "किलो"],
        ["Dry fruit gift box", "Dry fruit gift box", null, null],
    ])("reads %s", (line, name, price, unit) => {
        expect(parseProductList(line)).toEqual([{ name, price, unit }]);
    });

    it("skips blank and repeated lines", () => {
        expect(parseProductList("Figs 1400/kg\n\nfigs 1300/kg\n  \nWalnuts").map((p) => p.name)).toEqual(["Figs", "Walnuts"]);
    });

    it("keeps numbers that are part of a name", () => {
        expect(parseProductList("Cashews W320 1050/kg")).toEqual([{ name: "Cashews W320", price: 105000, unit: "kg" }]);
    });
});

describe("numbers the AI made up", () => {
    it("finds a price that was never given", () => {
        expect(inventedNumbers("Almonds at ₹799 today", "Almonds ₹900 per kg")).toEqual(["799"]);
    });
    it("accepts the same number written differently", () => {
        expect(inventedNumbers("काजू ₹१,१०० किलो", "Cashews ₹1100 per kg")).toEqual([]);
    });
});

describe("what a shopkeeper asked for", () => {
    it.each([
        ["Hi!", "HELP"],
        ["how many views this month", "STATS"],
        ["How many people saw my shop?", "STATS"],
        ["show my reviews", "REVIEWS"],
        ["any new messages?", "MESSAGES"],
        ["what should I do next", "TODO"],
        ["coins", "COINS"],
        ["post it", "PUBLISH"],
        ["why is my shop quiet on Mondays", "ASK"],
    ])("%s", (text, intent) => expect(readIntent(text).intent).toBe(intent));

    it("keeps the topic as it was typed", () => {
        expect(readIntent("Write a post about Kashmiri Saffron")).toEqual({ intent: "WRITE", topic: "Kashmiri Saffron" });
    });
});

describe("opening hours", () => {
    const hours: Hours = { wed: ["10:00", "20:00"], thu: null };
    // 23 December 2026 is a Wednesday. India is five and a half hours ahead of UTC.
    it.each([
        ["2026-12-23T04:00:00Z", false, "Opens at 10 am"],
        ["2026-12-23T06:00:00Z", true, "Open until 8 pm"],
        ["2026-12-23T14:30:00Z", false, "Closed now"],
        ["2026-12-23T19:00:00Z", false, "Closed today"],
    ])("%s", (at, open, label) => expect(openNow(hours, new Date(at))).toEqual({ open, label }));

    it("says nothing when no hours are saved", () => expect(openNow({})).toBeNull());
    it("refuses a closing time before the opening time", () => {
        expect(shopFields.shape.hours.safeParse({ mon: ["20:00", "10:00"] }).success).toBe(false);
    });
});

describe("links", () => {
    it("accepts only Google for the review button", () => {
        expect(googleLink("https://g.page/r/abc/review")).toBe("https://g.page/r/abc/review");
        expect(googleLink("https://g.page.example.com/r/abc")).toBeNull();
        expect(googleLink("http://g.page/r/abc")).toBeNull();
        expect(googleLink("javascript:alert(1)")).toBeNull();
    });
    it("prefers the owner's own link", () => {
        expect(reviewLink({ googlePlaceId: "abc", googleReviewUrl: "https://g.page/r/x" })).toBe("https://g.page/r/x");
        expect(reviewLink({ googlePlaceId: "a b", googleReviewUrl: null })).toContain("placeid=a%20b");
        expect(reviewLink({ googlePlaceId: null, googleReviewUrl: null })).toBeNull();
    });
});

describe("small helpers", () => {
    it("reads Indian mobile numbers", () => {
        for (const n of ["9800000001", "+91 98000 00001", "098000-00001"]) expect(indianMobile(n)).toBe("9800000001");
        for (const n of ["1234567890", "98000", "+1 9800000001 22"]) expect(indianMobile(n)).toBeNull();
    });
    it("uses the date in India", () => {
        expect(indiaDay(new Date("2026-12-23T19:00:00Z")).toISOString()).toBe("2026-12-24T00:00:00.000Z");
    });
    it("makes web addresses", () => expect(slugify("Shree Dry Fruits & Spices!")).toBe("shree-dry-fruits-and-spices"));
    it("makes codes without look-alike letters", () => {
        for (let i = 0; i < 200; i++) expect(newShopCode()).toMatch(/^[2-9a-hjkmnp-z]{8}$/);
    });
    it("encrypts tokens and notices tampering", () => {
        const stored = encryptSecret("token-value");
        expect(stored).not.toContain("token-value");
        expect(decryptSecret(stored)).toBe("token-value");
        const damaged = Buffer.from(stored.slice(7), "base64");
        damaged[damaged.length - 1] ^= 1;
        expect(decryptSecret("enc:v1:" + damaged.toString("base64"))).toBe("");
        expect(safeEqual("abc", "abcd")).toBe(false);
    });
});
