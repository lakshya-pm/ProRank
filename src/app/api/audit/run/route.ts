import { z } from "zod";
import { ApiError, route } from "@/lib/http";
import { auditListing } from "@/lib/audit";
import { auditLimit } from "@/lib/audit-limit";
import { scanArea } from "@/lib/scans";
import { searchTerm } from "@/lib/schemas";
import { readListing } from "@/lib/ticket";

export const maxDuration = 120;
const RADIUS = 1000;

/** Second step of the free check: the listing's audit and a small rank map of 9 places. Nothing is saved. */
export const POST = route({ access: "public", body: z.object({ ticket: z.string().max(4000), term: searchTerm }) }, async ({ body, ip }) => {
    const listing = await readListing(body.ticket);
    if (listing.lat === null || listing.lng === null) throw new ApiError(400, "Google shows no location for this business, so its area cannot be checked");
    await auditLimit(ip, "run");
    const scan = await scanArea(listing.placeId, { lat: listing.lat, lng: listing.lng }, body.term, RADIUS, 3);
    const { score, checks } = auditListing(listing, scan.rivals);
    return {
        listing: { name: listing.name, rating: listing.rating, reviews: listing.reviews },
        score,
        checks: checks.map(({ id, has, title, done }) => ({ id, title: done ? has : title, done })),
        scan: { cells: scan.cells, top3: scan.top3, average: scan.average, radius: RADIUS, rivals: scan.rivals.slice(0, 5) },
    };
});
