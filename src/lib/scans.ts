import type { Prisma, Shop } from "@prisma/client";
import prisma from "./prisma";
import { ApiError } from "./http";
import { searchFrom, type Listing } from "./listings";
import { grid, readScan, type Rival, type ScanResult } from "./ranking";

/** Checks one search from a grid of places. A few places may fail; they are tried once more. */
export async function scanArea(placeId: string, center: { lat: number; lng: number }, term: string, radius: number, size: number): Promise<ScanResult> {
    const look = (p: { lat: number; lng: number }) => searchFrom(term, p.lat, p.lng);
    const points = grid(center, radius, size);
    const first = await Promise.allSettled(points.map(look));
    if (first.filter((r) => r.status === "rejected").length > points.length / 2) {
        throw (first.find((r) => r.status === "rejected") as PromiseRejectedResult).reason;
    }
    const results = await Promise.all(first.map((r, i) => (r.status === "fulfilled" ? r.value : look(points[i]))));
    return readScan(placeId, results);
}

/** Checks a search for a shop and saves the result, so later checks can be compared with it. */
export async function runScan(shop: Shop, term: string) {
    if (!shop.googlePlaceId || shop.lat === null || shop.lng === null) {
        throw new ApiError(409, "Link your Google listing first, so we know which business to look for");
    }
    const size = 5;
    const result = await scanArea(shop.googlePlaceId, { lat: shop.lat, lng: shop.lng }, term, shop.rankRadius, size);
    const [scan] = await prisma.$transaction([
        prisma.rankScan.create({
            data: {
                shopId: shop.id,
                term,
                size,
                radius: shop.rankRadius,
                cells: result.cells,
                found: result.found,
                top3: result.top3,
                average: result.average,
                rating: result.you?.rating,
                reviews: result.you?.reviews,
                rivals: result.rivals as unknown as Prisma.InputJsonValue,
            },
        }),
        ...(result.you ? [prisma.shop.update({ where: { id: shop.id }, data: listingFields(result.you) })] : []),
    ]);
    return scan;
}

export const listingFields = (listing: Listing) => ({ listing: listing as unknown as Prisma.InputJsonValue, listingAt: new Date() });

/** The newest check of each search, each with the one before it. */
export async function latestScans(shopId: string) {
    const scans = await prisma.rankScan.findMany({ where: { shopId }, orderBy: { createdAt: "desc" }, take: 200 });
    const byTerm = new Map<string, typeof scans>();
    for (const scan of scans) byTerm.set(scan.term, [...(byTerm.get(scan.term) || []), scan]);
    return byTerm;
}

export const rivalsOf = (scan: { rivals: Prisma.JsonValue }) => scan.rivals as unknown as Rival[];
export const cellsOf = (scan: { cells: Prisma.JsonValue }) => scan.cells as unknown as (number | null)[];
export const listingOf = (shop: { listing: Prisma.JsonValue }) => shop.listing as unknown as Listing | null;
