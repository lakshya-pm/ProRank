import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID!;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET!;

export async function GET(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.redirect(new URL("/login", req.url));
        }

        const { searchParams } = new URL(req.url);
        const code = searchParams.get("code");
        const error = searchParams.get("error");

        if (error) {
            console.error("Google OAuth error:", error);
            return NextResponse.redirect(
                new URL("/dashboard/settings?error=google_denied", req.url)
            );
        }

        if (!code) {
            return NextResponse.redirect(
                new URL("/dashboard/settings?error=no_code", req.url)
            );
        }

        // Exchange code for tokens
        const redirectUri = `${(process.env.NEXT_PUBLIC_APP_URL || '').trim()}/api/auth/google/callback`;
        const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({
                code,
                client_id: GOOGLE_CLIENT_ID,
                client_secret: GOOGLE_CLIENT_SECRET,
                redirect_uri: redirectUri,
                grant_type: "authorization_code",
            }),
        });

        const tokenData = await tokenRes.json();

        if (!tokenData.access_token) {
            console.error("Token exchange failed:", tokenData);
            return NextResponse.redirect(
                new URL("/dashboard/settings?error=token_failed", req.url)
            );
        }

        // Get user info from Google
        const userInfoRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
            headers: { Authorization: `Bearer ${tokenData.access_token}` },
        });
        const userInfo = await userInfoRes.json();

        // Try to fetch GMB accounts
        let accountName = userInfo.name || userInfo.email || "Google Account";
        let extAccountId = userInfo.id;

        try {
            const accountsRes = await fetch(
                "https://mybusinessaccountmanagement.googleapis.com/v1/accounts",
                { headers: { Authorization: `Bearer ${tokenData.access_token}` } }
            );
            const accountsData = await accountsRes.json();

            if (accountsData.accounts && accountsData.accounts.length > 0) {
                const account = accountsData.accounts[0];
                accountName = account.accountName || accountName;
                extAccountId = account.name || extAccountId; // e.g. "accounts/123456"
            }
        } catch (e) {
            console.warn("Could not fetch GMB accounts:", e);
        }

        // Calculate token expiry
        const tokenExpiry = tokenData.expires_in
            ? new Date(Date.now() + tokenData.expires_in * 1000)
            : null;

        // Upsert platform connection
        await prisma.platform.upsert({
            where: {
                userId_type_extAccountId: {
                    userId: session.userId,
                    type: "GOOGLE",
                    extAccountId: extAccountId,
                },
            },
            create: {
                userId: session.userId,
                type: "GOOGLE",
                accessToken: tokenData.access_token,
                refreshToken: tokenData.refresh_token || null,
                tokenExpiry,
                extAccountId,
                accountName,
                accountEmail: userInfo.email || null,
                isVerified: true,
            },
            update: {
                accessToken: tokenData.access_token,
                refreshToken: tokenData.refresh_token || undefined,
                tokenExpiry,
                accountName,
                accountEmail: userInfo.email || null,
                isVerified: true,
            },
        });

        // ── Fetch and store Google Business Profile locations ──
        try {
            // First get the platform we just upserted
            const platform = await prisma.platform.findFirst({
                where: { userId: session.userId, type: "GOOGLE" },
            });

            if (platform && extAccountId) {
                // Fetch locations from GMB API
                const locationsRes = await fetch(
                    `https://mybusinessbusinessinformation.googleapis.com/v1/${extAccountId}/locations?readMask=name,title,storefrontAddress,phoneNumbers,websiteUri,categories,metadata`,
                    { headers: { Authorization: `Bearer ${tokenData.access_token}` } }
                );
                const locationsData = await locationsRes.json();
                console.log("[Google] Locations response:", JSON.stringify(locationsData).substring(0, 500));

                if (locationsData.locations && locationsData.locations.length > 0) {
                    for (const loc of locationsData.locations) {
                        const locationName = loc.name || ""; // e.g. "locations/12345"
                        const title = loc.title || accountName || "My Business";
                        const address = loc.storefrontAddress;
                        const phone = loc.phoneNumbers?.primaryPhone || undefined;
                        const website = loc.websiteUri || undefined;
                        const categories = loc.categories?.primaryCategory?.displayName 
                            ? [loc.categories.primaryCategory.displayName, ...(loc.categories.additionalCategories || []).map((c: any) => c.displayName)]
                            : [];
                        const addressStr = address 
                            ? `${address.addressLines?.join(", ") || ""}, ${address.locality || ""}, ${address.administrativeArea || ""} ${address.postalCode || ""}`.trim()
                            : "Address not available";

                        await prisma.location.upsert({
                            where: {
                                platformId_externalId: {
                                    platformId: platform.id,
                                    externalId: locationName,
                                },
                            },
                            create: {
                                platformId: platform.id,
                                externalId: locationName,
                                name: title,
                                address: addressStr,
                                phone,
                                website,
                                categories,
                            },
                            update: {
                                name: title,
                                address: addressStr,
                                phone,
                                website,
                                categories,
                            },
                        });
                        console.log(`[Google] Stored location: ${title} (${locationName})`);
                    }
                } else {
                    console.warn("[Google] No locations found for this account. User may need to create a business profile first.");
                }
            }
        } catch (locErr: any) {
            console.warn("[Google] Could not fetch locations (non-critical):", locErr?.message);
            // Don't fail - the platform is still connected, locations can be retried
        }

        return NextResponse.redirect(
            new URL("/dashboard/settings?success=google_connected", req.url)
        );
    } catch (error) {
        console.error("Google OAuth callback error:", error);
        return NextResponse.redirect(
            new URL("/dashboard/settings?error=callback_failed", req.url)
        );
    }
}
