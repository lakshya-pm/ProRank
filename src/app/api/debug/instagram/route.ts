import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const META_APP_ID = process.env.META_APP_ID!;
const META_APP_SECRET = process.env.META_APP_SECRET!;

// Diagnostic endpoint to debug Instagram detection - tries multiple methods
export async function GET() {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
        }

        const fbPlatform = await prisma.platform.findFirst({
            where: { userId: session.userId, type: "FACEBOOK" },
        });

        if (!fbPlatform) {
            return NextResponse.json({ error: "No Facebook platform found" });
        }

        const accessToken = fbPlatform.accessToken;
        const results: Record<string, unknown> = {};

        // Method 1: Standard me/accounts (current approach)
        try {
            const pagesRes = await fetch(
                `https://graph.facebook.com/v21.0/me/accounts?fields=id,name,access_token,instagram_business_account&access_token=${accessToken}`
            );
            results.method1_pages = await pagesRes.json();
        } catch (e) {
            results.method1_error = String(e);
        }

        // Method 2: Token introspection to see connected assets
        try {
            const appToken = `${META_APP_ID}|${META_APP_SECRET}`;
            const debugRes = await fetch(
                `https://graph.facebook.com/v21.0/debug_token?input_token=${accessToken}&access_token=${appToken}`
            );
            results.method2_token_debug = await debugRes.json();
        } catch (e) {
            results.method2_error = String(e);
        }

        // Method 3: Try directly querying the known IG account ID 
        try {
            const knownIgId = "17841443249457357";
            const igRes = await fetch(
                `https://graph.facebook.com/v21.0/${knownIgId}?fields=id,username,name,profile_picture_url,biography,followers_count&access_token=${accessToken}`
            );
            results.method3_direct_ig = await igRes.json();
        } catch (e) {
            results.method3_error = String(e);
        }

        // Method 4: Try me with accounts nested field
        try {
            const meRes = await fetch(
                `https://graph.facebook.com/v21.0/me?fields=id,name,accounts{id,name,instagram_business_account{id,username}}&access_token=${accessToken}`
            );
            results.method4_me_nested = await meRes.json();
        } catch (e) {
            results.method4_error = String(e);
        }

        // Method 5: Try getting connected Instagram accounts via user node
        try {
            const igAccRes = await fetch(
                `https://graph.facebook.com/v21.0/me/instagram_accounts?fields=id,username&access_token=${accessToken}`
            );
            results.method5_ig_accounts = await igAccRes.json();
        } catch (e) {
            results.method5_error = String(e);
        }

        // Method 6: Try /me/businesses for business discovery
        try {
            const bizRes = await fetch(
                `https://graph.facebook.com/v21.0/me/businesses?access_token=${accessToken}`
            );
            results.method6_businesses = await bizRes.json();
        } catch (e) {
            results.method6_error = String(e);
        }

        // Existing platforms in DB
        const allPlatforms = await prisma.platform.findMany({
            where: { userId: session.userId },
            select: { type: true, extAccountId: true, accountName: true, isVerified: true },
        });

        return NextResponse.json({
            success: true,
            existingPlatforms: allPlatforms,
            ...results,
        });
    } catch (error) {
        return NextResponse.json({ error: "Debug failed", details: String(error) }, { status: 500 });
    }
}
