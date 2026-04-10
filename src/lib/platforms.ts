/**
 * Platform Integration Layer
 * Real API integrations for Google Business Profile, Facebook, and Instagram.
 * 
 * Bug 1 Fix: validateImageUrl() pre-checks URLs before sending to Meta
 * Bug 2 Fix: Instagram container status polling + retry on error_subcode 2207008
 * Bug 3 Fix: GBP calls go through rate limiter (imported from rate-limiter.ts)
 */

import { gbpRateLimiter } from "./rate-limiter";

// ═══════ IMAGE URL VALIDATION (Bug 1 Fix) ═══════
// Meta APIs reject private, signed, redirect, or non-image URLs.
// This function does a HEAD request to verify the URL is publicly accessible.

async function validateImageUrl(imageUrl: string): Promise<{ valid: boolean; reason?: string }> {
    try {
        // Quick format check — must be a clean Cloudinary URL
        if (!imageUrl.startsWith("https://res.cloudinary.com/")) {
            return { valid: false, reason: `URL is not a public Cloudinary URL: ${imageUrl.substring(0, 80)}` };
        }

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 8000);

        const response = await fetch(imageUrl, {
            method: "HEAD",
            signal: controller.signal,
            redirect: "error", // Reject redirects — Meta won't follow them
        });

        clearTimeout(timeout);

        if (!response.ok) {
            return { valid: false, reason: `URL returned HTTP ${response.status}` };
        }

        const contentType = response.headers.get("content-type") || "";
        if (!contentType.startsWith("image/")) {
            return { valid: false, reason: `Content-Type is not an image: ${contentType}` };
        }

        return { valid: true };
    } catch (error: any) {
        if (error?.name === "AbortError") {
            return { valid: false, reason: "URL validation timed out (8s)" };
        }
        // fetch with redirect: "error" throws on redirects
        if (error?.message?.includes("redirect")) {
            return { valid: false, reason: "URL redirects — Meta will reject it" };
        }
        return { valid: false, reason: `URL validation failed: ${error?.message}` };
    }
}

// ═══════ GOOGLE BUSINESS PROFILE ═══════
// Uses Google My Business API v4 (now part of Google Business Profile API)
// All GBP write operations go through the rate limiter (Bug 3 Fix)

export async function googleCreatePost(
    accessToken: string,
    locationName: string,  // format: "accounts/{accountId}/locations/{locationId}"
    caption: string,
    imageUrl?: string
) {
    // Extract locationId for rate limiter
    const locationId = locationName.split("/").pop() || locationName;

    return gbpRateLimiter.execute(locationId, async () => {
        try {
            const body: any = {
                languageCode: "en",
                summary: caption,
                topicType: "STANDARD",
            };

            if (imageUrl) {
                body.media = [{
                    mediaFormat: "PHOTO",
                    sourceUrl: imageUrl,
                }];
            }

            const res = await fetch(
                `https://mybusiness.googleapis.com/v4/${locationName}/localPosts`,
                {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${accessToken}`,
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify(body),
                }
            );

            if (!res.ok) {
                const error = await res.text();
                console.error("[Google] Create post error:", error);

                // Bug 3: Distinguish quota errors from auth errors
                if (res.status === 429 || (res.status === 400 && error.includes("quota"))) {
                    console.error("[Google] QUOTA ERROR — rate limit exceeded for location:", locationId);
                }

                return { success: false, error: `Google API error: ${res.status}` };
            }

            const data = await res.json();
            return {
                success: true,
                externalId: data.name || `google_post_${Date.now()}`,
            };
        } catch (error: any) {
            console.error("[Google] Create post failed:", error?.message);
            return { success: false, error: error?.message || "Failed to create Google post" };
        }
    });
}

export async function googleFetchReviews(accessToken: string, locationName: string) {
    try {
        const res = await fetch(
            `https://mybusiness.googleapis.com/v4/${locationName}/reviews`,
            {
                headers: {
                    Authorization: `Bearer ${accessToken}`,
                },
            }
        );

        if (!res.ok) {
            const error = await res.text();
            console.error("[Google] Fetch reviews error:", error);
            return { success: false, reviews: [], error: `Google API error: ${res.status}` };
        }

        const data = await res.json();
        const reviews = (data.reviews || []).map((r: any) => ({
            externalId: r.reviewId || r.name,
            reviewer: r.reviewer?.displayName || "Anonymous",
            reviewerImg: r.reviewer?.profilePhotoUrl || null,
            rating: r.starRating === "FIVE" ? 5 : r.starRating === "FOUR" ? 4 : r.starRating === "THREE" ? 3 : r.starRating === "TWO" ? 2 : 1,
            content: r.comment || "",
            reviewDate: r.createTime || new Date().toISOString(),
            reply: r.reviewReply?.comment || null,
            repliedAt: r.reviewReply?.updateTime || null,
        }));

        return { success: true, reviews };
    } catch (error: any) {
        console.error("[Google] Fetch reviews failed:", error?.message);
        return { success: false, reviews: [], error: error?.message };
    }
}

export async function googleReplyToReview(
    accessToken: string,
    reviewName: string,  // format: "accounts/{accountId}/locations/{locationId}/reviews/{reviewId}"
    reply: string
) {
    // Extract locationId from the review path
    const parts = reviewName.split("/");
    const locationId = parts.length >= 4 ? parts[3] : reviewName;

    return gbpRateLimiter.execute(locationId, async () => {
        try {
            const res = await fetch(
                `https://mybusiness.googleapis.com/v4/${reviewName}/reply`,
                {
                    method: "PUT",
                    headers: {
                        Authorization: `Bearer ${accessToken}`,
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({ comment: reply }),
                }
            );

            if (!res.ok) {
                const error = await res.text();
                console.error("[Google] Reply error:", error);

                if (res.status === 429 || (res.status === 400 && error.includes("quota"))) {
                    console.error("[Google] QUOTA ERROR on review reply for location:", locationId);
                }

                return { success: false, error: `Google API error: ${res.status}` };
            }

            return { success: true };
        } catch (error: any) {
            console.error("[Google] Reply failed:", error?.message);
            return { success: false, error: error?.message };
        }
    });
}

export async function googleFetchLocations(accessToken: string) {
    try {
        // First get accounts
        const accountsRes = await fetch(
            "https://mybusinessaccountmanagement.googleapis.com/v1/accounts",
            {
                headers: { Authorization: `Bearer ${accessToken}` },
            }
        );

        if (!accountsRes.ok) {
            const error = await accountsRes.text();
            console.error("[Google] Fetch accounts error:", error);
            return { success: false, locations: [], error: `Google API error: ${accountsRes.status}` };
        }

        const accountsData = await accountsRes.json();
        const accounts = accountsData.accounts || [];

        const allLocations: any[] = [];

        for (const account of accounts) {
            try {
                const locRes = await fetch(
                    `https://mybusinessbusinessinformation.googleapis.com/v1/${account.name}/locations?readMask=name,title,storefrontAddress,phoneNumbers,websiteUri,regularHours`,
                    {
                        headers: { Authorization: `Bearer ${accessToken}` },
                    }
                );

                if (locRes.ok) {
                    const locData = await locRes.json();
                    const locations = (locData.locations || []).map((loc: any) => ({
                        externalId: loc.name,
                        name: loc.title || "Unnamed Location",
                        address: loc.storefrontAddress
                            ? [loc.storefrontAddress.addressLines?.join(", "), loc.storefrontAddress.locality, loc.storefrontAddress.administrativeArea].filter(Boolean).join(", ")
                            : "",
                        phone: loc.phoneNumbers?.primaryPhone || null,
                        website: loc.websiteUri || null,
                        categories: [],
                    }));
                    allLocations.push(...locations);
                }
            } catch (e) {
                console.warn("[Google] Error fetching locations for account:", account.name, e);
            }
        }

        return { success: true, locations: allLocations };
    } catch (error: any) {
        console.error("[Google] Fetch locations failed:", error?.message);
        return { success: false, locations: [], error: error?.message };
    }
}

// ═══════ GOOGLE BUSINESS PROFILE — Full Profile Fetch ═══════

export async function googleFetchProfile(accessToken: string, locationName: string) {
    try {
        const readMask = "name,title,phoneNumbers,categories,storefrontAddress,websiteUri,regularHours,profile,serviceItems,metadata";
        const res = await fetch(
            `https://mybusinessbusinessinformation.googleapis.com/v1/${locationName}?readMask=${readMask}`,
            {
                headers: { Authorization: `Bearer ${accessToken}` },
            }
        );

        if (!res.ok) {
            const error = await res.text();
            console.error("[Google] Fetch profile error:", error);
            return { success: false, profile: null, error: `Google API error: ${res.status}` };
        }

        const data = await res.json();
        return {
            success: true,
            profile: {
                name: data.name,
                title: data.title,
                phone: data.phoneNumbers?.primaryPhone || null,
                website: data.websiteUri || null,
                description: data.profile?.description || null,
                primaryCategory: data.categories?.primaryCategory?.displayName || null,
                primaryCategoryId: data.categories?.primaryCategory?.name || null,
                additionalCategories: (data.categories?.additionalCategories || []).map((c: any) => c.displayName),
                services: (data.serviceItems || []).map((s: any) => ({
                    name: s.structuredServiceItem?.serviceTypeId || s.freeFormServiceItem?.label || "Unknown",
                    description: s.freeFormServiceItem?.label || s.structuredServiceItem?.description || "",
                })),
                address: data.storefrontAddress
                    ? [data.storefrontAddress.addressLines?.join(", "), data.storefrontAddress.locality, data.storefrontAddress.administrativeArea].filter(Boolean).join(", ")
                    : "",
                city: data.storefrontAddress?.locality || "",
            },
        };
    } catch (error: any) {
        console.error("[Google] Fetch profile failed:", error?.message);
        return { success: false, profile: null, error: error?.message };
    }
}

// ═══════ GOOGLE BUSINESS PROFILE — Update Profile ═══════

export async function googleUpdateProfile(
    accessToken: string,
    locationName: string,
    updates: {
        description?: string;
        phone?: string;
        website?: string;
    }
) {
    const locationId = locationName.split("/").pop() || locationName;

    return gbpRateLimiter.execute(locationId, async () => {
        try {
            const body: any = {};
            const updateMask: string[] = [];

            if (updates.description) {
                body.profile = { description: updates.description };
                updateMask.push("profile.description");
            }
            if (updates.phone) {
                body.phoneNumbers = { primaryPhone: updates.phone };
                updateMask.push("phoneNumbers.primaryPhone");
            }
            if (updates.website) {
                body.websiteUri = updates.website;
                updateMask.push("websiteUri");
            }

            if (updateMask.length === 0) {
                return { success: true, message: "No updates to apply" };
            }

            const res = await fetch(
                `https://mybusinessbusinessinformation.googleapis.com/v1/${locationName}?updateMask=${updateMask.join(",")}`,
                {
                    method: "PATCH",
                    headers: {
                        Authorization: `Bearer ${accessToken}`,
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify(body),
                }
            );

            if (!res.ok) {
                const error = await res.text();
                console.error("[Google] Update profile error:", error);

                if (res.status === 429 || (res.status === 400 && error.includes("quota"))) {
                    console.error("[Google] QUOTA ERROR on profile update for location:", locationId);
                }

                return { success: false, error: `Google API error: ${res.status} — ${error}` };
            }

            return { success: true };
        } catch (error: any) {
            console.error("[Google] Update profile failed:", error?.message);
            return { success: false, error: error?.message };
        }
    });
}

// ═══════ GOOGLE TOKEN REFRESH ═══════

export async function googleRefreshToken(refreshToken: string): Promise<string | null> {
    try {
        const res = await fetch("https://oauth2.googleapis.com/token", {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({
                client_id: process.env.GOOGLE_CLIENT_ID!,
                client_secret: process.env.GOOGLE_CLIENT_SECRET!,
                refresh_token: refreshToken,
                grant_type: "refresh_token",
            }),
        });

        if (!res.ok) return null;
        const data = await res.json();
        return data.access_token || null;
    } catch {
        return null;
    }
}

// ═══════ FACEBOOK ═══════

export async function facebookCreatePost(
    accessToken: string,
    pageId: string,
    caption: string,
    imageUrl?: string
) {
    try {
        let url: string;
        let body: URLSearchParams;

        if (imageUrl) {
            // Bug 1 Fix: Validate image URL before sending to Meta
            console.log("[Facebook] Validating imageUrl:", imageUrl);
            const validation = await validateImageUrl(imageUrl);
            
            if (!validation.valid) {
                console.warn(`[Facebook] Image URL invalid (${validation.reason}). Falling back to text-only post.`);
                // Fall back to text-only post instead of failing entirely
                url = `https://graph.facebook.com/v18.0/${pageId}/feed`;
                body = new URLSearchParams({
                    message: caption,
                    access_token: accessToken,
                });
            } else {
                console.log("[Facebook] Image URL validated ✅. Posting with image.");
                url = `https://graph.facebook.com/v18.0/${pageId}/photos`;
                body = new URLSearchParams({
                    url: imageUrl,
                    message: caption,
                    access_token: accessToken,
                });
            }
        } else {
            url = `https://graph.facebook.com/v18.0/${pageId}/feed`;
            body = new URLSearchParams({
                message: caption,
                access_token: accessToken,
            });
        }

        const res = await fetch(url, {
            method: "POST",
            body,
        });

        if (!res.ok) {
            const error = await res.text();
            console.error("[Facebook] Create post error:", error);
            return { success: false, error: `Facebook error: ${error.substring(0, 200)}` };
        }

        const data = await res.json();
        return {
            success: true,
            externalId: data.id || data.post_id || `fb_post_${Date.now()}`,
        };
    } catch (error: any) {
        console.error("[Facebook] Create post failed:", error?.message);
        return { success: false, error: error?.message };
    }
}

export async function facebookFetchPageReviews(accessToken: string, pageId: string) {
    try {
        const res = await fetch(
            `https://graph.facebook.com/v18.0/${pageId}/ratings?fields=reviewer,rating,review_text,created_time&access_token=${accessToken}`
        );

        if (!res.ok) {
            return { success: false, reviews: [] };
        }

        const data = await res.json();
        const reviews = (data.data || []).map((r: any) => ({
            externalId: r.reviewer?.id || `fb_review_${Date.now()}`,
            reviewer: r.reviewer?.name || "Anonymous",
            rating: r.rating || 5,
            content: r.review_text || "",
            reviewDate: r.created_time || new Date().toISOString(),
        }));

        return { success: true, reviews };
    } catch (error: any) {
        console.error("[Facebook] Fetch reviews failed:", error?.message);
        return { success: false, reviews: [] };
    }
}

// ═══════ INSTAGRAM (Bug 2 Fix: Atomic container → poll → publish) ═══════

async function pollContainerStatus(
    accessToken: string,
    containerId: string,
    maxWaitMs: number = 30_000,
    pollIntervalMs: number = 2_000
): Promise<{ ready: boolean; status: string; error?: string }> {
    const startTime = Date.now();

    while (Date.now() - startTime < maxWaitMs) {
        try {
            const res = await fetch(
                `https://graph.facebook.com/v18.0/${containerId}?fields=status_code,status&access_token=${accessToken}`
            );

            if (!res.ok) {
                const error = await res.text();
                console.warn("[Instagram] Container status check failed:", error);
                // Don't break — keep polling
            } else {
                const data = await res.json();
                const statusCode = data.status_code;
                console.log(`[Instagram] Container ${containerId} status: ${statusCode}`);

                if (statusCode === "FINISHED") {
                    return { ready: true, status: "FINISHED" };
                }

                if (statusCode === "ERROR") {
                    const errorMsg = data.status || "Container processing error";
                    return { ready: false, status: "ERROR", error: errorMsg };
                }

                // Still IN_PROGRESS — continue polling
            }
        } catch (e: any) {
            console.warn("[Instagram] Poll error:", e?.message);
        }

        await new Promise(r => setTimeout(r, pollIntervalMs));
    }

    return { ready: false, status: "TIMEOUT", error: `Container not ready after ${maxWaitMs / 1000}s` };
}

export async function instagramCreatePost(
    accessToken: string,
    igBusinessId: string,
    caption: string,
    imageUrl: string
) {
    // Bug 1 Fix: Validate image URL before sending to Instagram
    console.log("[Instagram] Validating imageUrl:", imageUrl);
    const validation = await validateImageUrl(imageUrl);
    if (!validation.valid) {
        console.error(`[Instagram] Image URL is invalid: ${validation.reason}`);
        return { success: false, error: `Image URL is not publicly accessible: ${validation.reason}` };
    }
    console.log("[Instagram] Image URL validated ✅");

    // Bug 2 Fix: Atomic create → poll → publish with retry
    const MAX_ATTEMPTS = 2; // 1 original + 1 retry

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
        try {
            console.log(`[Instagram] Attempt ${attempt}/${MAX_ATTEMPTS} — Creating media container...`);

            // Step 1: Create media container
            const containerRes = await fetch(
                `https://graph.facebook.com/v18.0/${igBusinessId}/media`,
                {
                    method: "POST",
                    body: new URLSearchParams({
                        image_url: imageUrl,
                        caption,
                        access_token: accessToken,
                    }),
                }
            );

            if (!containerRes.ok) {
                const error = await containerRes.text();
                console.error("[Instagram] Create container error:", error);

                // Parse error for specific subcodes
                try {
                    const errorJson = JSON.parse(error);
                    const subcode = errorJson?.error?.error_subcode;
                    console.error("[Instagram] Error subcode:", subcode);
                } catch { /* not JSON */ }

                return { success: false, error: `Instagram error: ${error.substring(0, 200)}` };
            }

            const containerData = await containerRes.json();
            const containerId = containerData.id;
            console.log("[Instagram] Container created:", containerId);

            // Step 2 (Bug 2 Fix): Poll container status until FINISHED
            const pollResult = await pollContainerStatus(accessToken, containerId);

            if (!pollResult.ready) {
                console.error("[Instagram] Container not ready:", pollResult.error);
                if (attempt < MAX_ATTEMPTS) {
                    console.log("[Instagram] Will retry with a new container...");
                    await new Promise(r => setTimeout(r, 3000));
                    continue; // Retry from Step 1
                }
                return { success: false, error: `Instagram container failed: ${pollResult.error}` };
            }

            // Step 3: Publish the container (immediately after FINISHED — no intervening awaits)
            const publishRes = await fetch(
                `https://graph.facebook.com/v18.0/${igBusinessId}/media_publish`,
                {
                    method: "POST",
                    body: new URLSearchParams({
                        creation_id: containerId,
                        access_token: accessToken,
                    }),
                }
            );

            if (!publishRes.ok) {
                const error = await publishRes.text();
                console.error("[Instagram] Publish error:", error);

                // Bug 2 Fix: Parse error_subcode — retry from Step 1 on 2207008 or 2207001
                try {
                    const errorJson = JSON.parse(error);
                    const subcode = errorJson?.error?.error_subcode;
                    console.error("[Instagram] Publish error subcode:", subcode);

                    if ((subcode === 2207008 || subcode === 2207001) && attempt < MAX_ATTEMPTS) {
                        console.log("[Instagram] Container expired/invalid. Retrying from Step 1...");
                        await new Promise(r => setTimeout(r, 3000));
                        continue; // Retry from Step 1
                    }
                } catch { /* not JSON */ }

                return { success: false, error: `Instagram publish error: ${publishRes.status}` };
            }

            const publishData = await publishRes.json();
            console.log("[Instagram] Published successfully:", publishData.id);
            return {
                success: true,
                externalId: publishData.id || `ig_post_${Date.now()}`,
            };
        } catch (error: any) {
            console.error(`[Instagram] Attempt ${attempt} failed:`, error?.message);
            if (attempt >= MAX_ATTEMPTS) {
                return { success: false, error: error?.message };
            }
            await new Promise(r => setTimeout(r, 3000));
        }
    }

    return { success: false, error: "Instagram post failed after all attempts" };
}

// ═══════ UNIFIED POST FUNCTION ═══════

export async function publishToplatform(
    platform: string,
    accessToken: string,
    externalId: string,
    caption: string,
    imageUrl?: string
) {
    switch (platform) {
        case "GOOGLE":
            return googleCreatePost(accessToken, externalId, caption, imageUrl);
        case "FACEBOOK":
            return facebookCreatePost(accessToken, externalId, caption, imageUrl);
        case "INSTAGRAM":
            if (!imageUrl) throw new Error("Instagram requires an image");
            return instagramCreatePost(accessToken, externalId, caption, imageUrl);
        default:
            throw new Error(`Unknown platform: ${platform}`);
    }
}
