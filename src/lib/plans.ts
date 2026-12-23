/**
 * Prices and limits. This is the only place to change them.
 * Whole rupees and dollars. The server reads these when an order is created.
 */
export type Currency = "INR" | "USD";

export const PLANS = {
    free: {
        name: "Free",
        tagline: "See where you stand",
        price: null,
        coinsPerMonth: 0,
        shops: 1,
        terms: 1,
        products: 20,
        replies: false,
        agent: false,
        social: false,
        features: ["Audit of your Google listing", "A rank map for one search", "Google review QR poster"],
    },
    starter: {
        name: "Starter",
        tagline: "Review Engine",
        price: { INR: { setup: 35_000, monthly: 8_000 }, USD: { setup: 499, monthly: 99 } },
        coinsPerMonth: 500,
        shops: 1,
        terms: 1,
        products: 100,
        replies: true,
        agent: false,
        social: false,
        features: [
            "Google review monitoring",
            "A reply written for every review",
            "Review QR and link, the same for every customer",
            "Weekly rank map for one search",
            "Weekly report by email",
        ],
    },
    full: {
        name: "Full Automation",
        tagline: "Reviews, WhatsApp, Maps and social",
        price: { INR: { setup: 65_000, monthly: 15_000 }, USD: { setup: 799, monthly: 199 } },
        coinsPerMonth: 2_000,
        shops: 1,
        terms: 5,
        products: 1_000,
        replies: true,
        agent: true,
        social: true,
        features: [
            "Everything in Starter",
            "AI WhatsApp agent, day and night, in Hindi and English",
            "Hot leads passed to you",
            "Weekly rank maps for 5 searches, with the businesses above you",
            "Up to one post a day for Google, Facebook and Instagram",
            "Product catalogue the agent answers from",
        ],
    },
    enterprise: {
        name: "Enterprise",
        tagline: "3 or more locations",
        price: null,
        coinsPerMonth: 10_000,
        shops: 50,
        terms: 10,
        products: 5_000,
        replies: true,
        agent: true,
        social: true,
        features: [
            "Everything in Full Automation, for each location",
            "All locations on one page",
            "Assistant notes for each location",
            "Weekly rank maps for 10 searches at each location",
        ],
    },
} as const;

export type PlanId = keyof typeof PLANS;
export const isPlanId = (id: string): id is PlanId => Object.hasOwn(PLANS, id);

export const COIN_PACKS = [
    { id: "small", coins: 500, INR: 499, USD: 9 },
    { id: "large", coins: 2_500, INR: 1_999, USD: 29 },
] as const;

export const COIN_COSTS = { CAPTION: 10, IMAGE: 50, REPLY: 5, RANK: 10 } as const;

export const WELCOME_COINS = 100;

export const money = (amount: number, currency: Currency) =>
    `${currency === "INR" ? "₹" : "$"}${amount.toLocaleString(currency === "INR" ? "en-IN" : "en-US", { maximumFractionDigits: 2 })}`;
/** The same, for amounts kept in paise or cents. */
export const smallMoney = (amount: number, currency: string) => money(amount / 100, currency === "USD" ? "USD" : "INR");
