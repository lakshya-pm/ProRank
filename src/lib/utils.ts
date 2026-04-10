import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

export function formatCoins(coins: number): string {
    return coins.toLocaleString("en-IN");
}

export function formatPrice(paise: number): string {
    return `₹${(paise / 100).toLocaleString("en-IN")}`;
}

export function formatDate(date: Date | string): string {
    return new Date(date).toLocaleDateString("en-IN", {
        year: "numeric",
        month: "long",
        day: "numeric",
    });
}

export function generateOTP(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
}

export function generateShortCode(): string {
    const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
    let result = "";
    for (let i = 0; i < 8; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
}

// Coin costs — single source of truth
export const COIN_COSTS = {
    GENERATE_CAPTION: 50,
    GENERATE_IMAGE: 100,
    PUBLISH_POST: 20,
    AI_REVIEW_REPLY: 10,
    COMPETITOR_ANALYSIS: 50,
    GMB_HEALTH_AUDIT: 0,   // Free — sales hook
    QR_GENERATION: 0,       // Free — drives reviews
    KEYWORD_SEARCH: 0,
} as const;

// Subscription plans for end clients (amounts in ₹)
export const SUBSCRIPTION_PLANS = {
    starter: { name: "Starter", monthly: 2999, yearly: 29990, posts: 10, reviews: 50 },
    growth: { name: "Growth", monthly: 4999, yearly: 49990, posts: 25, reviews: -1 },  // -1 = unlimited
    pro: { name: "Pro", monthly: 9999, yearly: 99990, posts: -1, reviews: -1 },
} as const;

// Revenue split (percentages)
export const REVENUE_SPLIT = {
    DIRECT_CLIENT: { platform: 100, franchise: 0, master: 0 },
    FRANCHISE_CLIENT: { platform: 30, franchise: 70, master: 0 },
    MASTER_SUB_CLIENT: { platform: 20, franchise: 70, master: 10 },
} as const;

// Franchise license fees (₹)
export const FRANCHISE_FEES = {
    FRANCHISE: 100000,        // ₹1 Lakh
    MASTER_FRANCHISE: 500000, // ₹5 Lakh
} as const;

// Coin packs for wallet (franchise owners buy these)
export const COIN_PACKS = [
    { id: "starter", coins: 500, price: 199, perCoin: "₹0.40" },
    { id: "value", coins: 1500, price: 499, perCoin: "₹0.33", popular: true },
    { id: "pro", coins: 5000, price: 1499, perCoin: "₹0.30" },
    { id: "mega", coins: 15000, price: 3999, perCoin: "₹0.27" },
    { id: "bulk", coins: 50000, price: 9999, perCoin: "₹0.20", franchiseOnly: true },
] as const;

// Billing discounts
export const BILLING_DISCOUNTS: Record<string, number> = {
    MONTHLY: 0,
    QUARTERLY: 0.1,
    HALF_YEARLY: 0.15,
    YEARLY: 0.2,
};

