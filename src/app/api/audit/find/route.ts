import { z } from "zod";
import { route } from "@/lib/http";
import { auditLimit } from "@/lib/audit-limit";
import { COUNTRIES, type Country } from "@/lib/countries";
import { findBusinesses } from "@/lib/listings";
import { signListing } from "@/lib/ticket";

const body = z.object({
    name: z.string().trim().min(2, "Enter your business name").max(80),
    area: z.string().trim().min(2, "Enter your area and city").max(80),
    country: z.enum(Object.keys(COUNTRIES) as [Country]),
});

/** First step of the free check: which business is it? */
export const POST = route({ access: "public", body }, async ({ body, ip }) => {
    await auditLimit(ip, "find");
    const found = await findBusinesses(body.name, body.area, body.country);
    return { listings: await Promise.all(found.map(async (listing) => ({ ...listing, ticket: await signListing(listing) }))) };
});
