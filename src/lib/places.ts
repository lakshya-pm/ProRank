import { configured, endpoints } from "./env";
import { ApiError } from "./http";

/**
 * Live lookups on Google Maps. Google does not allow ratings or names to be stored,
 * so only place ids are saved and everything else is fetched when someone looks.
 */
export interface Place {
    id: string;
    name: string;
    address: string;
    rating: number | null;
    reviews: number;
    mapsUrl: string | null;
    hasPhone?: boolean;
    hasHours?: boolean;
    photos?: number;
}

const FIELDS = ["id", "displayName", "formattedAddress", "rating", "userRatingCount", "googleMapsUri"];

interface GooglePlace {
    id: string;
    displayName?: { text: string };
    formattedAddress?: string;
    rating?: number;
    userRatingCount?: number;
    googleMapsUri?: string;
    nationalPhoneNumber?: string;
    regularOpeningHours?: object;
    photos?: object[];
}

function toPlace(p: GooglePlace): Place {
    return {
        id: p.id,
        name: p.displayName?.text || "",
        address: p.formattedAddress || "",
        rating: p.rating ?? null,
        reviews: p.userRatingCount ?? 0,
        mapsUrl: p.googleMapsUri || null,
    };
}

async function call(path: string, mask: string, body?: object) {
    if (!configured.places()) throw new ApiError(503, "Google Maps lookups are not set up yet.");
    const res = await fetch(`${endpoints.places()}${path}`, {
        method: body ? "POST" : "GET",
        headers: {
            "X-Goog-Api-Key": process.env.GOOGLE_PLACES_API_KEY!,
            "X-Goog-FieldMask": mask,
            "Content-Type": "application/json",
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
        signal: AbortSignal.timeout(12_000),
        cache: "no-store",
    }).catch(() => null);
    if (!res?.ok) {
        console.error("[places] refused", res?.status, (await res?.text())?.slice(0, 300));
        throw new ApiError(502, "Google Maps did not answer. Please try again.");
    }
    return res.json();
}

export async function searchPlaces(query: string, count = 10): Promise<Place[]> {
    const data = await call("/places:searchText", FIELDS.map((f) => `places.${f}`).join(","), {
        textQuery: query,
        pageSize: count,
        regionCode: "IN",
    });
    return (data.places || []).map(toPlace);
}

export async function getPlace(id: string): Promise<Place> {
    const mask = [...FIELDS, "nationalPhoneNumber", "regularOpeningHours", "photos"].join(",");
    const p: GooglePlace = await call(`/places/${encodeURIComponent(id)}`, mask);
    return { ...toPlace(p), hasPhone: !!p.nationalPhoneNumber, hasHours: !!p.regularOpeningHours, photos: p.photos?.length || 0 };
}

export interface Comparison {
    you: Place | null;
    others: Place[];
    rank: number | null;
    medianReviews: number;
    medianRating: number | null;
    notes: string[];
}

const median = (values: number[]) => {
    if (values.length === 0) return 0;
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

/** Works out where the shop stands. Every note comes from the numbers, not from a guess. */
export function compare(you: Place | null, found: Place[]): Comparison {
    const others = found.filter((p) => p.id !== you?.id);
    const ratings = others.flatMap((p) => (p.rating === null ? [] : [p.rating]));
    const medianReviews = Math.round(median(others.map((p) => p.reviews)));
    const medianRating = ratings.length ? Math.round(median(ratings) * 10) / 10 : null;
    const position = you ? found.findIndex((p) => p.id === you.id) : -1;
    const notes: string[] = [];

    if (you && others.length > 0) {
        const more = others.filter((p) => p.reviews > you.reviews).length;
        notes.push(
            more === 0
                ? `You have the most Google reviews here (${you.reviews}).`
                : `${more} of the other ${others.length} ${others.length === 1 ? "shop has" : "shops have"} more Google reviews than you. You have ${you.reviews}; the middle shop has ${medianReviews}.`,
        );
        if (you.rating !== null && medianRating !== null) {
            const gap = Math.round((you.rating - medianRating) * 10) / 10;
            notes.push(
                gap >= 0
                    ? `Your ${you.rating} rating is ${gap === 0 ? "the same as" : `${gap} above`} the middle shop.`
                    : `Your ${you.rating} rating is ${Math.abs(gap)} below the middle shop (${medianRating}).`,
            );
        }
        if (position === -1) notes.push("Your shop did not come up in this Google Maps search.");
        if (you.hasPhone === false) notes.push("Your Google listing has no phone number.");
        if (you.hasHours === false) notes.push("Your Google listing has no opening hours.");
        if ((you.photos ?? 0) < 5) notes.push("Your Google listing has fewer than 5 photos.");
    }
    return { you, others, rank: position >= 0 ? position + 1 : null, medianReviews, medianRating, notes };
}
