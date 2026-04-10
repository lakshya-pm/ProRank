import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const META_APP_ID = process.env.META_APP_ID!;
const META_APP_SECRET = process.env.META_APP_SECRET!;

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
            console.error("Facebook OAuth error:", error);
            return NextResponse.redirect(
                new URL("/dashboard/settings?error=facebook_denied", req.url)
            );
        }

        if (!code) {
            return NextResponse.redirect(
                new URL("/dashboard/settings?error=no_code", req.url)
            );
        }

        // Exchange code for access token
        const redirectUri = `${(process.env.NEXT_PUBLIC_APP_URL || '').trim()}/api/auth/facebook/callback`;
        const tokenRes = await fetch(
            `https://graph.facebook.com/v21.0/oauth/access_token?` +
            new URLSearchParams({
                client_id: META_APP_ID,
                client_secret: META_APP_SECRET,
                redirect_uri: redirectUri,
                code,
            })
        );

        const tokenData = await tokenRes.json();

        if (!tokenData.access_token) {
            console.error("Facebook token exchange failed:", tokenData);
            return NextResponse.redirect(
                new URL("/dashboard/settings?error=token_failed", req.url)
            );
        }

        // Exchange for long-lived token (60 days instead of 1 hour)
        const longLivedRes = await fetch(
            `https://graph.facebook.com/v21.0/oauth/access_token?` +
            new URLSearchParams({
                grant_type: "fb_exchange_token",
                client_id: META_APP_ID,
                client_secret: META_APP_SECRET,
                fb_exchange_token: tokenData.access_token,
            })
        );

        const longLivedData = await longLivedRes.json();
        const accessToken = longLivedData.access_token || tokenData.access_token;
        const expiresIn = longLivedData.expires_in || tokenData.expires_in || 5184000;

        // Get user info + pages
        const meRes = await fetch(
            `https://graph.facebook.com/v21.0/me?fields=id,name,email&access_token=${accessToken}`
        );
        const meData = await meRes.json();

        const tokenExpiry = new Date(Date.now() + expiresIn * 1000);

        // ═══ EXTRACT PAGE ID + PAGE TOKEN ═══
        // To post to a Facebook Page, we need the PAGE access token (not user token)
        let fbPageId: string | null = null;
        let fbPageAccessToken: string | null = null;
        let fbPageName: string | null = null;

        // Method 1: Try me/accounts (works for standard Facebook Login)
        try {
            const pagesRes = await fetch(
                `https://graph.facebook.com/v21.0/me/accounts?fields=id,name,access_token,instagram_business_account&access_token=${accessToken}`
            );
            const pagesData = await pagesRes.json();
            if (pagesData.data && pagesData.data.length > 0) {
                const page = pagesData.data[0]; // Use first page
                fbPageId = page.id;
                fbPageAccessToken = page.access_token;
                fbPageName = page.name;
                console.log("✅ Facebook Page found via me/accounts:", page.name, page.id);
            }
        } catch (e) {
            console.warn("me/accounts failed:", e);
        }

        // Method 2: Fallback — use token introspection for FB Login for Business
        if (!fbPageId) {
            try {
                const appToken = `${META_APP_ID}|${META_APP_SECRET}`;
                const debugRes = await fetch(
                    `https://graph.facebook.com/v21.0/debug_token?input_token=${accessToken}&access_token=${appToken}`
                );
                const debugData = await debugRes.json();
                const pagesScope = debugData.data?.granular_scopes?.find(
                    (s: { scope: string; target_ids?: string[] }) => s.scope === "pages_manage_posts"
                );
                const pageIds: string[] = pagesScope?.target_ids || [];
                if (pageIds.length > 0) {
                    fbPageId = pageIds[0];
                    // Fetch page access token using user token
                    const pageTokenRes = await fetch(
                        `https://graph.facebook.com/v21.0/${fbPageId}?fields=access_token,name&access_token=${accessToken}`
                    );
                    const pageTokenData = await pageTokenRes.json();
                    if (pageTokenData.access_token) {
                        fbPageAccessToken = pageTokenData.access_token;
                        fbPageName = pageTokenData.name;
                        console.log("✅ Facebook Page found via token introspection:", fbPageId);
                    }
                }
            } catch (e) {
                console.warn("Token introspection for pages failed:", e);
            }
        }

        // Save Facebook platform connection (with page token if found)
        await prisma.platform.upsert({
            where: {
                userId_type_extAccountId: {
                    userId: session.userId,
                    type: "FACEBOOK",
                    extAccountId: meData.id,
                },
            },
            create: {
                userId: session.userId,
                type: "FACEBOOK",
                accessToken,
                refreshToken: null,
                tokenExpiry,
                extAccountId: meData.id,
                accountName: fbPageName || meData.name || "Facebook Account",
                accountEmail: meData.email || null,
                pageId: fbPageId,
                pageAccessToken: fbPageAccessToken,
                isVerified: true,
            },
            update: {
                accessToken,
                tokenExpiry,
                accountName: fbPageName || meData.name || "Facebook Account",
                accountEmail: meData.email || null,
                pageId: fbPageId,
                pageAccessToken: fbPageAccessToken,
                isVerified: true,
            },
        });

        // Also try to connect Instagram Business account
        let igSaved = false;
        try {
            // Method 1: Standard approach via me/accounts → pages → instagram_business_account
            const pagesRes = await fetch(
                `https://graph.facebook.com/v21.0/me/accounts?fields=id,name,access_token,instagram_business_account&access_token=${accessToken}`
            );
            const pagesData = await pagesRes.json();

            if (pagesData.data && pagesData.data.length > 0) {
                for (const page of pagesData.data) {
                    if (page.instagram_business_account) {
                        const igId = page.instagram_business_account.id;
                        const igRes = await fetch(
                            `https://graph.facebook.com/v21.0/${igId}?fields=username,name&access_token=${page.access_token}`
                        );
                        const igData = await igRes.json();

                        await prisma.platform.upsert({
                            where: {
                                userId_type_extAccountId: {
                                    userId: session.userId,
                                    type: "INSTAGRAM",
                                    extAccountId: igId,
                                },
                            },
                            create: {
                                userId: session.userId,
                                type: "INSTAGRAM",
                                accessToken: page.access_token,
                                tokenExpiry,
                                extAccountId: igId,
                                accountName: igData.username || igData.name || "Instagram",
                                isVerified: true,
                            },
                            update: {
                                accessToken: page.access_token,
                                tokenExpiry,
                                accountName: igData.username || igData.name || "Instagram",
                                isVerified: true,
                            },
                        });
                        igSaved = true;
                        console.log("✅ Instagram saved via pages method:", igData.username);
                    }
                }
            }

            // Method 2: Fallback for "Facebook Login for Business" apps where me/accounts is empty
            // Use token introspection to find granted Instagram account IDs from granular_scopes
            if (!igSaved) {
                console.log("Pages empty, trying token introspection fallback...");
                const appToken = `${META_APP_ID}|${META_APP_SECRET}`;
                const debugRes = await fetch(
                    `https://graph.facebook.com/v21.0/debug_token?input_token=${accessToken}&access_token=${appToken}`
                );
                const debugData = await debugRes.json();

                if (debugData.data?.granular_scopes) {
                    const igScope = debugData.data.granular_scopes.find(
                        (s: { scope: string; target_ids?: string[] }) => s.scope === "instagram_basic"
                    );
                    const igTargetIds: string[] = igScope?.target_ids || [];

                    for (const igId of igTargetIds) {
                        // Query Instagram account directly with user access token
                        const igRes = await fetch(
                            `https://graph.facebook.com/v21.0/${igId}?fields=id,username,name&access_token=${accessToken}`
                        );
                        const igData = await igRes.json();

                        if (igData.id) {
                            await prisma.platform.upsert({
                                where: {
                                    userId_type_extAccountId: {
                                        userId: session.userId,
                                        type: "INSTAGRAM",
                                        extAccountId: igData.id,
                                    },
                                },
                                create: {
                                    userId: session.userId,
                                    type: "INSTAGRAM",
                                    accessToken,
                                    tokenExpiry,
                                    extAccountId: igData.id,
                                    accountName: igData.username || igData.name || "Instagram",
                                    isVerified: true,
                                },
                                update: {
                                    accessToken,
                                    tokenExpiry,
                                    accountName: igData.username || igData.name || "Instagram",
                                    isVerified: true,
                                },
                            });
                            igSaved = true;
                            console.log("✅ Instagram saved via token introspection:", igData.username);
                        }
                    }
                }
            }
        } catch (igError) {
            console.warn("Could not auto-connect Instagram:", igError);
        }

        return NextResponse.redirect(
            new URL("/dashboard/settings?success=facebook_connected", req.url)
        );
    } catch (error) {
        console.error("Facebook OAuth callback error:", error);
        return NextResponse.redirect(
            new URL("/dashboard/settings?error=callback_failed", req.url)
        );
    }
}
