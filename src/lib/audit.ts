import type { Listing } from "./listings";
import { reviewGap, type Rival } from "./ranking";

export interface Check {
    id: string;
    /** How it reads once it is done. */
    has: string;
    /** What to do while it is not. */
    title: string;
    why: string;
    points: number;
    done: boolean;
    href: string;
}

/**
 * Checks a public Google listing. Google says local results depend on relevance, distance and prominence:
 * complete details help the first, reviews and mentions help the last, and distance cannot be changed.
 * https://support.google.com/business/answer/7091
 */
export function auditListing(listing: Listing, rivals: Pick<Rival, "reviews">[] = []): { score: number; checks: Check[] } {
    const profile = "/dashboard/profile";
    const poster = "/dashboard/poster";
    const gap = reviewGap(listing.reviews, rivals);
    // Without rivals to compare with, 10 reviews is the first step.
    const goal = Math.max(10, gap?.typical ?? 0);
    const checks: Check[] = [
        {
            id: "claimed",
            has: "Claimed by you",
            title: "Claim your Google listing",
            why: "Until you claim it, anyone can suggest changes and you cannot answer reviews.",
            points: 15,
            done: listing.claimed,
            href: "https://business.google.com",
        },
        {
            id: "category",
            has: "More than one category",
            title: "Add a second category",
            why: `Google matches searches to your categories. ${listing.category ? `You only have “${listing.category}”.` : "You have none."}`,
            points: 10,
            done: listing.categories.length > 1,
            href: profile,
        },
        {
            id: "hours",
            has: "Opening hours",
            title: "Add your opening hours",
            why: "People filter for places that are open now.",
            points: 15,
            done: listing.hasHours,
            href: profile,
        },
        {
            id: "phone",
            has: "Phone number",
            title: "Add your phone number",
            why: "The Call button only shows when there is one.",
            points: 10,
            done: !!listing.phone,
            href: profile,
        },
        {
            id: "website",
            has: "Website link",
            title: "Add a website link",
            why: "Google also learns what you do from your website. A page on Instagram or Facebook is better than nothing.",
            points: 10,
            done: !!listing.website,
            href: profile,
        },
        {
            id: "photos",
            has: "10 photos or more",
            title: "Add photos until you have at least 10",
            why: `You have ${listing.photos}. Show the front, the inside and what you sell.`,
            points: 15,
            done: listing.photos >= 10,
            href: profile,
        },
        {
            id: "reviews",
            has: "Enough Google reviews",
            title: `Reach ${goal} Google reviews`,
            why:
                gap && gap.typical > 10
                    ? `You have ${listing.reviews}. The three businesses that show up most have about ${gap.typical}.`
                    : `You have ${listing.reviews}. Ask every customer with your QR poster.`,
            points: 15,
            done: listing.reviews >= goal,
            href: poster,
        },
        {
            id: "rating",
            has: "Rating above 4.0",
            title: "Bring your rating above 4.0",
            why: `It is ${listing.rating ?? "empty"} now. Answer unhappy reviews, fix what they mention and ask more customers.`,
            points: 10,
            done: (listing.rating ?? 0) >= 4,
            href: "/dashboard/reviews",
        },
    ];
    const total = checks.reduce((sum, c) => sum + c.points, 0);
    const earned = checks.filter((c) => c.done).reduce((sum, c) => sum + c.points, 0);
    return { score: Math.round((earned / total) * 100), checks };
}
