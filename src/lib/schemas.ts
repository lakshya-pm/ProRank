import { z } from "zod";
import { DAYS, LANGUAGES, RADII, SIGN_COLORS } from "./categories";
import { COUNTRIES, fullNumber, type Country } from "./countries";
import { ApiError } from "./http";
import { indianMobile } from "./utils";
import { isOwnPhoto } from "./storage";

export const mobile = z.string().transform((value, ctx) => {
    const phone = indianMobile(value);
    if (!phone) {
        ctx.addIssue({ code: "custom", message: "Enter a 10-digit mobile number" });
        return z.NEVER;
    }
    return phone;
});

export const email = z.string().trim().toLowerCase().max(200).email("Enter a valid email address");

/** Empty text becomes null, so clearing a field in a form clears it in the database. */
const text = (max: number, label: string) =>
    z
        .string()
        .trim()
        .max(max, `${label} can be up to ${max} characters`)
        .transform((v) => v || null)
        .nullable();

export const photo = z.union([
    z.literal("").transform(() => null),
    z.null(),
    z.string().refine(isOwnPhoto, "Please upload the photo here"),
]);

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Times look like 10:00");
const dayHours = z
    .tuple([time, time])
    .refine(([open, close]) => open < close, "Closing time must be after opening time")
    .nullable();

const link = z.union([
    z.literal("").transform(() => null),
    z.null(),
    z
        .string()
        .trim()
        .max(300)
        .transform((v) => (/^https?:\/\//i.test(v) ? v : `https://${v}`))
        .refine((v) => URL.canParse(v) && new URL(v).hostname.includes("."), "That web address does not look right"),
]);

export const shopFields = z.object({
    name: z.string().trim().min(2, "Enter the business name").max(80, "The name can be up to 80 characters"),
    category: z.string().trim().min(2, "Say what kind of business it is").max(60),
    description: text(750, "The description"),
    address: text(200, "The address"),
    city: text(60, "The city"),
    country: z.enum(Object.keys(COUNTRIES) as [Country]),
    /** Checked against the country in `contactNumbers`. */
    phone: text(20, "The phone number"),
    whatsapp: text(20, "The WhatsApp number"),
    website: link,
    hours: z.partialRecord(z.enum(DAYS.map(([key]) => key)), dayHours).nullable(),
    photoUrl: photo,
    signColor: z.enum(Object.keys(SIGN_COLORS) as [keyof typeof SIGN_COLORS]),
    rankRadius: z.number().int().refine((r) => (RADII as readonly number[]).includes(r), "Choose a size from the list"),
    postLanguage: z.enum(LANGUAGES),
    postsPerWeek: z.number().int().min(0).max(7),
    autopilot: z.boolean(),
    autoReply: z.boolean(),
    autoPost: z.boolean(),
    agentOn: z.boolean(),
    agentNotes: text(3000, "The notes"),
});

/** Writes phone numbers in full, such as +919800000001, or says which one is wrong. */
export function contactNumbers<T extends { phone?: string | null; whatsapp?: string | null }>(fields: T, country: string): T {
    const result = { ...fields };
    for (const key of ["phone", "whatsapp"] as const) {
        if (!fields[key]) continue;
        const number = fullNumber(fields[key], country);
        if (!number) throw new ApiError(400, key === "phone" ? "That phone number does not look right" : "That WhatsApp number does not look right");
        result[key] = number;
    }
    return result;
}

/** A listing picked from a search, see ticket.ts. */
export const ticket = z.string().max(4000).optional();

export const searchTerm = z
    .string()
    .trim()
    .toLowerCase()
    .transform((t) => t.replace(/\s+/g, " "))
    .pipe(z.string().min(3, "Write what a customer would type").max(60, "Please keep the search under 60 characters"));

export const newShop = shopFields
    .partial()
    .required({ name: true, category: true })
    .extend({ ownerPhone: mobile.optional(), ticket, term: searchTerm.optional() });

export const productFields = z.object({
    name: z.string().trim().min(2, "Enter the product's name").max(80, "The name can be up to 80 characters"),
    localName: text(80, "The name"),
    /** Rupees or dollars in, paise or cents stored. */
    price: z.union([
        z.null(),
        z.literal("").transform(() => null),
        z.coerce
            .number("Enter the price as a number")
            .positive("The price must be more than zero")
            .max(10_000_000, "That price is too high")
            .transform((v) => Math.round(v * 100)),
    ]),
    unit: text(20, "The unit"),
    photoUrl: photo,
    inStock: z.boolean(),
});

export const newProduct = productFields.partial().required({ name: true });

/**
 * Reads a pasted price list, one product per line: "Almonds 900/kg", "Kaju - ₹1,100 per kg", "Gift box".
 * Lines without a clear price are kept with no price.
 */
export function parseProductList(list: string): { name: string; price: number | null; unit: string | null }[] {
    const seen = new Set<string>();
    const products = [];
    for (const raw of list.split("\n")) {
        const line = raw.replace(/^[\s•*\-\d.)]{0,4}(?=\p{L})/u, "").trim();
        if (!line) continue;
        const match = line.match(
            /^(.*?)[\s:,\-–=]*(?:₹|\$|£|rs\.?|inr|aed)?\s*(\d[\d,]*(?:\.\d{1,2})?)\s*(?:\/-)?\s*(?:(?:\/|per\s+)\s*([\p{L}\p{M}\d ]{1,20}))?$/iu,
        );
        let name = line;
        let price: number | null = null;
        let unit: string | null = null;
        if (match && /[\p{L}\p{M}]{2}/u.test(match[1])) {
            name = match[1].replace(/[\s:,\-–=]+$/, "").trim();
            price = Math.round(Number(match[2].replace(/,/g, "")) * 100) || null;
            unit = match[3]?.trim() || null;
        }
        name = name.slice(0, 80);
        const key = name.toLowerCase();
        if (name.length < 2 || seen.has(key)) continue;
        seen.add(key);
        products.push({ name, price, unit });
    }
    return products;
}
