import type { Listing } from "./listings";

/** How far down the results we look. */
export const DEPTH = 20;

export interface Point {
    lat: number;
    lng: number;
}

/** A square of places around the shop, row by row from the north-west. `radius` is metres from the shop to each side. */
export function grid(center: Point, radius: number, size: number): Point[] {
    const step = (2 * radius) / (size - 1);
    const latMetres = 111_320;
    const lngMetres = 111_320 * Math.cos((center.lat * Math.PI) / 180);
    return Array.from({ length: size * size }, (_, i) => ({
        lat: center.lat + (radius - Math.floor(i / size) * step) / latMetres,
        lng: center.lng + ((i % size) * step - radius) / lngMetres,
    }));
}

export interface Rival {
    placeId: string;
    name: string;
    rating: number | null;
    reviews: number;
    category: string | null;
    /** In how many places it was above the shop. */
    above: number;
    seen: number;
    average: number;
}

export interface ScanResult {
    /** Position at each place. Null: not in the first 20. */
    cells: (number | null)[];
    found: number;
    top3: number;
    average: number;
    you: Listing | null;
    rivals: Rival[];
}

/** Turns the results seen from each place into the shop's positions and the businesses it is up against. */
export function readScan(placeId: string, places: Listing[][]): ScanResult {
    const cells = places.map((results) => {
        const i = results.findIndex((r) => r.placeId === placeId);
        return i === -1 || i >= DEPTH ? null : i + 1;
    });
    const found = cells.filter((c) => c !== null).length;
    const total = cells.reduce<number>((sum, c) => sum + (c ?? DEPTH + 1), 0);

    const seen = new Map<string, { listing: Listing; positions: number[]; above: number }>();
    places.forEach((results, place) => {
        results.slice(0, DEPTH).forEach((listing, i) => {
            if (listing.placeId === placeId) return;
            const entry = seen.get(listing.placeId) || { listing, positions: [], above: 0 };
            entry.positions.push(i + 1);
            const mine = cells[place];
            if (mine === null || i + 1 < mine) entry.above++;
            seen.set(listing.placeId, entry);
        });
    });
    const rivals = [...seen.values()]
        .map(({ listing, positions, above }) => ({
            placeId: listing.placeId,
            name: listing.name,
            rating: listing.rating,
            reviews: listing.reviews,
            category: listing.category,
            above,
            seen: positions.length,
            average: round(
                (positions.reduce((a, b) => a + b, 0) + (places.length - positions.length) * (DEPTH + 1)) / places.length,
            ),
        }))
        .sort((a, b) => a.average - b.average)
        .slice(0, 10);

    return {
        cells,
        found,
        top3: cells.filter((c) => c !== null && c <= 3).length,
        average: round(total / cells.length),
        you: places.flat().find((l) => l.placeId === placeId) || null,
        rivals,
    };
}

const round = (n: number) => Math.round(n * 10) / 10;

export function median(values: number[]): number {
    if (values.length === 0) return 0;
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

type Measured = { top3: number; found: number; average: number; size: number; reviews?: number | null };

/** What moved between two checks of the same search, in plain words. */
export function change(now: Measured, before: Measured | null | undefined): { better: boolean | null; text: string } | null {
    if (!before || before.size !== now.size) return null;
    const top3 = now.top3 - before.top3;
    const average = round(before.average - now.average);
    if (top3 !== 0) {
        const n = Math.abs(top3);
        return { better: top3 > 0, text: `In the top 3 at ${n} ${top3 > 0 ? "more" : "fewer"} ${n === 1 ? "place" : "places"} than before` };
    }
    // Google shuffles results a little all the time. Less than half a position is noise.
    if (Math.abs(average) >= 0.5) {
        return { better: average > 0, text: `Average position ${average > 0 ? "up" : "down"} by ${Math.abs(average)}` };
    }
    return { better: null, text: "About the same as before" };
}

/** Where the review count stands against the three strongest businesses in the same search. */
export function reviewGap(reviews: number, rivals: Pick<Rival, "reviews">[]): { typical: number; missing: number } | null {
    const best = rivals.slice(0, 3).map((r) => r.reviews);
    if (best.length === 0) return null;
    const typical = Math.round(median(best));
    return { typical, missing: Math.max(0, typical - reviews) };
}
