/** How far the rank map reaches from the business to each side, in metres. */
export const RADII = [500, 1000, 2000, 5000, 10000] as const;

export const SIGN_COLORS = {
    green: "#047857",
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

/** "19:30" as "7:30 pm". */
export function clock(time: string): string {
    const [h, m] = time.split(":").map(Number);
    return `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "am" : "pm"}`;
}
