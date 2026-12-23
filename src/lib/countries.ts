/** Where ProRank can look up rankings. `lookup` is the country's number at DataForSEO. */
export const COUNTRIES = {
    IN: { name: "India", dial: "91", symbol: "₹", locale: "en-IN", lookup: 2356 },
    AE: { name: "United Arab Emirates", dial: "971", symbol: "AED ", locale: "en-AE", lookup: 2784 },
    AU: { name: "Australia", dial: "61", symbol: "A$", locale: "en-AU", lookup: 2036 },
    CA: { name: "Canada", dial: "1", symbol: "CA$", locale: "en-CA", lookup: 2124 },
    GB: { name: "United Kingdom", dial: "44", symbol: "£", locale: "en-GB", lookup: 2826 },
    SG: { name: "Singapore", dial: "65", symbol: "S$", locale: "en-SG", lookup: 2702 },
    US: { name: "United States", dial: "1", symbol: "$", locale: "en-US", lookup: 2840 },
} as const;

export type Country = keyof typeof COUNTRIES;
export const isCountry = (code: string): code is Country => Object.hasOwn(COUNTRIES, code);
export const country = (code: string) => COUNTRIES[isCountry(code) ? code : "IN"];

/** A product price, kept in paise or cents, in the shop's own money. */
export function price(amount: number, code: string): string {
    const { symbol, locale } = country(code);
    return `${symbol}${(amount / 100).toLocaleString(locale, { maximumFractionDigits: 2 })}`;
}

/** A phone number with its country code, such as +919800000001, or null when it cannot be one. */
export function fullNumber(input: string, code: string): string | null {
    const digits = input.replace(/\D/g, "");
    const { dial } = country(code);
    let full: string;
    if (/^\s*(\+|00)/.test(input)) full = digits.replace(/^00/, "");
    else if (digits.startsWith(dial) && digits.length > 10) full = digits;
    else full = dial + digits.replace(/^0+/, "");
    if (full.length < 9 || full.length > 15) return null;
    if (full.startsWith("91") && full.length !== 12) return null;
    return `+${full}`;
}
