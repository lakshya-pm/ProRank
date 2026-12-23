import crypto from "crypto";
import type { Prisma, Shop, User } from "@prisma/client";
import prisma from "./prisma";
import { ApiError } from "./http";
import { isAdmin } from "./auth";
import { indiaDay } from "./utils";

export const EVENTS = ["QR_SCAN", "REVIEW_TAP"] as const;
export type EventType = (typeof EVENTS)[number];

/** The shop, if this person may manage it: its owner, the partner looking after it, or an admin. */
export async function managedShop(user: User, shopId: string) {
    const shop = await prisma.shop.findUnique({
        where: { id: shopId },
        include: { owner: { select: { id: true, managedById: true } } },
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

/** Totals for the last `days` days, and for the same length of time before that. */
export async function eventTotals(shopId: string, days: number) {
    const start = new Date(indiaDay().getTime() - (days - 1) * 86_400_000);
    const sum = async (from: Date, to?: Date) => {
        const rows = await prisma.shopEvent.groupBy({ by: ["type"], where: { shopId, day: { gte: from, ...(to ? { lt: to } : {}) } }, _sum: { count: true } });
        return Object.fromEntries(EVENTS.map((e) => [e, rows.find((r) => r.type === e)?._sum.count || 0])) as Record<EventType, number>;
    };
    const [current, previous] = await Promise.all([sum(start), sum(new Date(start.getTime() - days * 86_400_000), start)]);
    return { current, previous };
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
