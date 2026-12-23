import crypto from "crypto";
import type { Prisma, Shop, User } from "@prisma/client";
import prisma from "./prisma";
import { ApiError } from "./http";
import { isAdmin } from "./auth";
import { indiaDay, slugify } from "./utils";

export const EVENTS = ["PAGE_VIEW", "WHATSAPP_TAP", "CALL_TAP", "DIRECTIONS_TAP", "QR_SCAN", "REVIEW_TAP"] as const;
export type EventType = (typeof EVENTS)[number];

/** Example shops are only listed when the site runs as a demo. Their pages always say they are examples. */
const demoMode = () => process.env.DEMO_MODE === "true";

export const publicShop = (): Prisma.ShopWhereInput => ({
    status: "LIVE",
    market: { isActive: true },
    ...(demoMode() ? {} : { isExample: false }),
});

/** The shop, if this person may manage it: its owner, the partner looking after it, or an admin. */
export async function managedShop(user: User, shopId: string) {
    const shop = await prisma.shop.findUnique({
        where: { id: shopId },
        include: { market: true, owner: { select: { id: true, managedById: true } } },
    });
    if (!shop) throw new ApiError(404, "We could not find that shop");
    if (shop.ownerId === user.id || isAdmin(user)) return shop;
    if (shop.addedById === user.id && shop.owner.managedById === user.id) return shop;
    // Same answer as a missing shop, so ids cannot be tested.
    throw new ApiError(404, "We could not find that shop");
}

export function managedShopsWhere(user: User): Prisma.ShopWhereInput {
    return { OR: [{ ownerId: user.id }, { addedById: user.id, owner: { managedById: user.id } }] };
}

export async function uniqueSlug(marketId: string, name: string, exceptId?: string): Promise<string> {
    const base = slugify(name) || "shop";
    for (let n = 1; n < 50; n++) {
        const slug = n === 1 ? base : `${base}-${n}`;
        const taken = await prisma.shop.findUnique({ where: { marketId_slug: { marketId, slug } }, select: { id: true } });
        if (!taken || taken.id === exceptId) return slug;
    }
    return `${base}-${crypto.randomBytes(3).toString("hex")}`;
}

/** Eight characters without look-alikes, so a code can be read out over the phone. */
export function newShopCode(): string {
    const alphabet = "23456789abcdefghjkmnpqrstuvwxyz";
    return Array.from({ length: 8 }, () => alphabet[crypto.randomInt(alphabet.length)]).join("");
}

export async function countEvent(shopId: string, type: EventType) {
    const day = indiaDay();
    await prisma.shopEvent.upsert({
        where: { shopId_type_day: { shopId, type, day } },
        create: { shopId, type, day, count: 1 },
        update: { count: { increment: 1 } },
    });
}

/** Totals for a shop over the last `days` days, and over the same length of time before that. */
export async function eventTotals(shopId: string, days: number) {
    const today = indiaDay();
    const start = new Date(today.getTime() - (days - 1) * 86_400_000);
    const before = new Date(start.getTime() - days * 86_400_000);
    const rows = await prisma.shopEvent.findMany({ where: { shopId, day: { gte: before } }, orderBy: { day: "asc" } });

    const zero = () => Object.fromEntries(EVENTS.map((e) => [e, 0])) as Record<EventType, number>;
    const current = zero();
    const previous = zero();
    const daily = new Map<string, { views: number; taps: number }>();
    for (let i = 0; i < days; i++) {
        daily.set(new Date(start.getTime() + i * 86_400_000).toISOString().slice(0, 10), { views: 0, taps: 0 });
    }
    for (const row of rows) {
        const type = row.type as EventType;
        if (!(type in current)) continue;
        if (row.day < start) {
            previous[type] += row.count;
            continue;
        }
        current[type] += row.count;
        const bucket = daily.get(row.day.toISOString().slice(0, 10));
        if (!bucket) continue;
        if (type === "PAGE_VIEW") bucket.views += row.count;
        if (type === "WHATSAPP_TAP" || type === "CALL_TAP" || type === "DIRECTIONS_TAP") bucket.taps += row.count;
    }
    return { current, previous, daily: [...daily].map(([day, v]) => ({ day, ...v })) };
}

/** Shops in a market matching what a buyer typed. Every word has to match something about the shop. */
export async function searchShops(marketId: string, options: { q?: string; category?: string; sells?: string }) {
    const words = (options.q || "").trim().slice(0, 80).split(/\s+/).filter(Boolean).slice(0, 6);
    return prisma.shop.findMany({
        where: {
            ...publicShop(),
            marketId,
            ...(options.category ? { category: options.category } : {}),
            ...(options.sells === "wholesale" ? { sellsAs: { in: ["WHOLESALE", "BOTH"] } } : {}),
            AND: words.map((word) => {
                const has = { contains: word, mode: "insensitive" as const };
                return {
                    OR: [
                        { name: has },
                        { localName: has },
                        { category: has },
                        { description: has },
                        { lane: has },
                        { products: { some: { OR: [{ name: has }, { localName: has }] } } },
                    ],
                };
            }),
        },
        // Shops we have visited come first, then the alphabet. Nobody can pay for a higher place.
        orderBy: [{ visitedAt: { sort: "desc", nulls: "last" } }, { name: "asc" }],
        take: 200,
        include: { products: { where: { inStock: true }, orderBy: { sort: "asc" }, take: 4 } },
    });
}

export async function recordSearch(marketId: string, q: string, results: number) {
    const term = q.trim().toLowerCase().replace(/\s+/g, " ").slice(0, 40);
    // Skip anything that could be a phone number or an address.
    if (term.length < 2 || /\d{5,}/.test(term) || term.includes("@")) return;
    const day = indiaDay();
    await prisma.marketSearch.upsert({
        where: { marketId_term_day: { marketId, term, day } },
        create: { marketId, term, day, count: 1, results },
        update: { count: { increment: 1 }, results },
    });
}

const REVIEW_HOSTS = ["g.page", "search.google.com", "maps.app.goo.gl", "goo.gl", "www.google.com", "google.com", "maps.google.com", "g.co"];

/** Only links that lead to Google are allowed behind the "review us on Google" button. */
export function googleLink(input: string): string | null {
    try {
        const url = new URL(input.trim());
        const host = url.hostname.toLowerCase();
        return url.protocol === "https:" && REVIEW_HOSTS.includes(host) ? url.toString() : null;
    } catch {
        return null;
    }
}

export function reviewLink(shop: Pick<Shop, "googlePlaceId" | "googleReviewUrl">): string | null {
    if (shop.googleReviewUrl) return shop.googleReviewUrl;
    if (shop.googlePlaceId) {
        return `https://search.google.com/local/writereview?placeid=${encodeURIComponent(shop.googlePlaceId)}`;
    }
    return null;
}

export function directionsLink(shop: Shop & { market: { name: string; city: string } }): string {
    const query = encodeURIComponent([shop.name, shop.market.name, shop.market.city].join(", "));
    const place = shop.googlePlaceId ? `&destination_place_id=${encodeURIComponent(shop.googlePlaceId)}` : "";
    return `https://www.google.com/maps/dir/?api=1&destination=${query}${place}`;
}
