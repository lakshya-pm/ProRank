export const CATEGORIES = [
    "Dry fruits & spices",
    "Fruits & vegetables",
    "Grocery & provisions",
    "Chocolates & sweets",
    "Bakery & cake supplies",
    "Cosmetics & perfumes",
    "Bags & luggage",
    "Clothing & textiles",
    "Footwear",
    "Jewellery & accessories",
    "Toys & party supplies",
    "Gifts & decorations",
    "Stationery & books",
    "Kitchenware & household",
    "Electronics & mobile",
    "Hardware & tools",
    "Pets & supplies",
    "Food & drinks",
    "Services & repairs",
    "Other",
] as const;

export const SIGN_COLORS = {
    green: "#0b6b4f",
    blue: "#1d4f91",
    red: "#a8261f",
    maroon: "#6b1d3a",
    mustard: "#8a6100",
    black: "#26282b",
} as const;
export type SignColor = keyof typeof SIGN_COLORS;

export const LANGUAGES = ["English", "Hindi", "Marathi", "Gujarati", "Hinglish"] as const;

export const DAYS = [
    ["mon", "Monday"],
    ["tue", "Tuesday"],
    ["wed", "Wednesday"],
    ["thu", "Thursday"],
    ["fri", "Friday"],
    ["sat", "Saturday"],
    ["sun", "Sunday"],
] as const;

export type Hours = Partial<Record<(typeof DAYS)[number][0], [string, string] | null>>;

/** "Open until 20:00", "Closed today" and so on, by the clock in India. Null when no hours are saved. */
export function openNow(hours: Hours | null | undefined, now: Date = new Date()): { open: boolean; label: string } | null {
    if (!hours || Object.keys(hours).length === 0) return null;
    const india = new Date(now.getTime() + 330 * 60_000);
    const day = DAYS[(india.getUTCDay() + 6) % 7][0];
    const today = hours[day];
    if (!today) return { open: false, label: "Closed today" };
    const time = india.toISOString().slice(11, 16);
    if (time < today[0]) return { open: false, label: `Opens at ${clock(today[0])}` };
    if (time >= today[1]) return { open: false, label: "Closed now" };
    return { open: true, label: `Open until ${clock(today[1])}` };
}

export function clock(time: string): string {
    const [h, m] = time.split(":").map(Number);
    return `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "am" : "pm"}`;
}
