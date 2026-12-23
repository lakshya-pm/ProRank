import { configured, endpoints } from "./env";
import { ApiError } from "./http";
import { country } from "./countries";

/**
 * Reads Google Maps the way a customer sees it, through DataForSEO.
 * Google has no official way to ask where a business ranks, so rank trackers use services like this one.
 * https://docs.dataforseo.com/v3/serp/google/maps/live/advanced/
 */
export interface Listing {
    placeId: string;
    name: string;
    address: string;
    lat: number | null;
    lng: number | null;
    category: string | null;
    categories: string[];
    rating: number | null;
    reviews: number;
    phone: string | null;
    website: string | null;
    photos: number;
    hasHours: boolean;
    claimed: boolean;
}

interface MapsItem {
    type: string;
    rank_group: number;
    place_id?: string | null;
    title?: string | null;
    address?: string | null;
    latitude?: number | null;
    longitude?: number | null;
    category?: string | null;
    additional_categories?: string[] | null;
    rating?: { value?: number | null; votes_count?: number | null } | null;
    phone?: string | null;
    url?: string | null;
    total_photos?: number | null;
    work_hours?: { timetable?: object | null } | null;
    is_claimed?: boolean | null;
}

function toListing(item: MapsItem): Listing {
    return {
        placeId: item.place_id || "",
        name: item.title || "",
        address: item.address || "",
        lat: item.latitude ?? null,
        lng: item.longitude ?? null,
        category: item.category || null,
        categories: [item.category, ...(item.additional_categories || [])].filter((c): c is string => !!c),
        rating: item.rating?.value ?? null,
        reviews: item.rating?.votes_count ?? 0,
        phone: item.phone || null,
        website: item.url || null,
        photos: item.total_photos ?? 0,
        hasHours: !!item.work_hours?.timetable,
        claimed: !!item.is_claimed,
    };
}

/** One Google Maps search. Adverts are left out. */
async function mapsSearch(keyword: string, where: { location_coordinate: string; search_places: boolean } | { location_code: number }, depth: number): Promise<Listing[]> {
    if (!configured.ranks()) throw new ApiError(503, "Google Maps lookups are not switched on yet.");
    const auth = Buffer.from(`${process.env.DATAFORSEO_LOGIN}:${process.env.DATAFORSEO_PASSWORD}`).toString("base64");
    const res = await fetch(`${endpoints.dataforseo()}/serp/google/maps/live/advanced`, {
        method: "POST",
        headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
        // Their format reads % and + as codes, so both are escaped.
        body: JSON.stringify([{ keyword: keyword.replace(/%/g, "%25").replace(/\+/g, "%2B"), language_code: "en", device: "mobile", os: "android", depth, ...where }]),
        signal: AbortSignal.timeout(45_000),
        cache: "no-store",
    }).catch(() => null);
    const task = (await res?.json().catch(() => null))?.tasks?.[0];
    // 40102 means the search worked and found nothing.
    if (task?.status_code === 40102) return [];
    if (!res?.ok || task?.status_code !== 20000) {
        console.error("[listings] refused", res?.status, task?.status_code, task?.status_message);
        throw new ApiError(502, "Google Maps results did not come through. Please try again in a few minutes.");
    }
    const items: MapsItem[] = task.result?.[0]?.items || [];
    return items
        .filter((i) => i.type === "maps_search" && i.place_id)
        .sort((a, b) => a.rank_group - b.rank_group)
        .map(toListing);
}

/** Finds a business by name, so its owner can pick the right listing. */
export async function findBusinesses(name: string, area: string, countryCode: string): Promise<Listing[]> {
    const found = await mapsSearch(`${name} ${area}`.trim(), { location_code: country(countryCode).lookup }, 20);
    return found.slice(0, 5);
}

/** The first 20 results for someone searching from this spot. */
export const searchFrom = (term: string, lat: number, lng: number) =>
    mapsSearch(term, { location_coordinate: `${lat.toFixed(7)},${lng.toFixed(7)},15z`, search_places: false }, 20);
