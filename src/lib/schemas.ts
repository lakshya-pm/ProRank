import { z } from "zod";
import { CATEGORIES, DAYS, LANGUAGES, SIGN_COLORS } from "./categories";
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
const optionalMobile = z.union([z.literal("").transform(() => null), z.null(), mobile]);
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

export const shopFields = z.object({
    name: z.string().trim().min(2, "Enter the shop's name").max(80, "The name can be up to 80 characters"),
    localName: text(80, "The name"),
    category: z.enum(CATEGORIES, "Choose what the shop sells"),
    description: text(700, "The description"),
    sellsAs: z.enum(["RETAIL", "WHOLESALE", "BOTH"]),
    minOrder: text(80, "The minimum order"),
    shopNumber: text(40, "The shop number"),
    lane: text(80, "The lane"),
    landmark: text(80, "The landmark"),
    whatsapp: optionalMobile,
    phone: optionalMobile,
    languages: z.array(z.string().max(30)).max(8),
    hours: z.partialRecord(z.enum(DAYS.map(([key]) => key)), dayHours).nullable(),
    photoUrl: photo,
    signColor: z.enum(Object.keys(SIGN_COLORS) as [keyof typeof SIGN_COLORS]),
    postLanguage: z.enum(LANGUAGES),
    autopilot: z.boolean(),
    autoReply: z.boolean(),
    autoPost: z.boolean(),
});

export const newShop = shopFields
    .partial()
    .required({ name: true, category: true })
    .extend({ marketId: z.string().min(1, "Choose a market"), ownerPhone: mobile.optional(), visited: z.boolean().optional() });

export const productFields = z.object({
    name: z.string().trim().min(2, "Enter the product's name").max(80, "The name can be up to 80 characters"),
    localName: text(80, "The name"),
    /** Rupees in, paise stored. */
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
            /^(.*?)[\s:,\-–=]*(?:₹|rs\.?|inr)?\s*(\d[\d,]*(?:\.\d{1,2})?)\s*(?:\/-)?\s*(?:(?:\/|per\s+)\s*([\p{L}\p{M}\d ]{1,20}))?$/iu,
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
