/**
 * Prices and limits. This is the only place to change them.
 * Amounts are in rupees. The server reads these when an order is created.
 */
export const PLANS = {
    free: {
        name: "Free",
        monthly: 0,
        yearly: 0,
        products: 15,
        shops: 1,
        coinsPerMonth: 0,
        autopilot: false,
        features: [
            "Your shop in the market directory",
            "Your own shop page with 15 products",
            "WhatsApp, call and directions buttons",
            "Google review QR poster to print",
        ],
    },
    shop: {
        name: "Shop",
        monthly: 499,
        yearly: 4990,
        products: 150,
        shops: 1,
        coinsPerMonth: 500,
        autopilot: true,
        features: [
            "Everything in Free, with 150 products",
            "Weekly autopilot: posts and review replies written for you",
            "500 AI coins every month",
            "Compare your Google rating with nearby shops",
        ],
    },
    plus: {
        name: "Shop Plus",
        monthly: 1499,
        yearly: 14990,
        products: 1000,
        shops: 5,
        coinsPerMonth: 2000,
        autopilot: true,
        features: [
            "Everything in Shop, for up to 5 shops",
            "1,000 products in each shop",
            "2,000 AI coins every month",
            "We set up your shop page and Google profile with you",
        ],
    },
} as const;

export type PlanId = keyof typeof PLANS;
export const isPlanId = (id: string): id is PlanId => Object.hasOwn(PLANS, id);

export const COIN_PACKS = [
    { id: "starter", coins: 500, price: 199 },
    { id: "value", coins: 1500, price: 499 },
    { id: "pro", coins: 5000, price: 1499 },
] as const;

export const COIN_COSTS = {
    CAPTION: 10,
    IMAGE: 50,
    REPLY: 5,
    NEARBY: 10,
} as const;

export const WELCOME_COINS = 100;

/** "10 months' price for 12" and so on, worked out from the numbers above. */
export function planPrice(plan: PlanId, months: 1 | 12): number {
    return months === 12 ? PLANS[plan].yearly : PLANS[plan].monthly;
}
