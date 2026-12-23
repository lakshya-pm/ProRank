"use client";

import type { ReactNode } from "react";
import type { Listing } from "@/lib/listings";
import { cn } from "@/lib/utils";

export type FoundListing = Listing & { ticket: string };

/** Businesses found on Google Maps, each with a button to pick it. */
export function ListingList({ listings, action, dark }: { listings: FoundListing[]; action: (listing: FoundListing) => ReactNode; dark?: boolean }) {
    const soft = dark ? "text-fog" : "text-body";
    if (listings.length === 0) return <p className={soft}>Google Maps found nothing with that name. Try the name exactly as it is on your board, and add your area.</p>;
    return (
        <div>
            <ul className={cn("divide-y", dark ? "divide-night-line" : "divide-line")}>
                {listings.map((l) => (
                    <li key={l.placeId} className="flex flex-wrap items-center justify-between gap-3 py-3">
                        <span className="min-w-0 flex-1 basis-52">
                            <b className="block">{l.name}</b>
                            <span className={cn("block text-sm", soft)}>{l.address}</span>
                            <span className={cn("text-sm", soft)}>{l.rating === null ? "No reviews yet" : `${l.rating} stars, ${l.reviews} reviews`}</span>
                        </span>
                        {action(l)}
                    </li>
                ))}
            </ul>
            <p className={cn("pt-1 text-sm", dark ? "text-fog" : "text-quiet")}>From Google Maps</p>
        </div>
    );
}
