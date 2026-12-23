import { jwtVerify, SignJWT } from "jose";
import { jwtSecret } from "./env";
import { ApiError } from "./http";
import type { Listing } from "./listings";

const key = () => new TextEncoder().encode(jwtSecret());

/**
 * A listing we looked up, signed. The browser holds it between "find my business" and "that is mine",
 * so the lookup is not paid for twice and nobody can send made-up details.
 */
export const signListing = (listing: Listing) =>
    new SignJWT({ listing }).setProtectedHeader({ alg: "HS256" }).setAudience("listing").setIssuedAt().setExpirationTime("2d").sign(key());

export async function readListing(ticket: string): Promise<Listing> {
    try {
        const { payload } = await jwtVerify(ticket, key(), { audience: "listing", algorithms: ["HS256"] });
        return payload.listing as Listing;
    } catch {
        throw new ApiError(400, "That search is too old. Please look for your business again.");
    }
}
