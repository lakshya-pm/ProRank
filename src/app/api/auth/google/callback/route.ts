import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { route } from "@/lib/http";
import { appUrl, endpoints } from "@/lib/env";
import { encryptSecret } from "@/lib/secrets";
import { stateMatches } from "@/lib/oauth-state";
import { listLocations } from "@/lib/google";

const back = (result: string) => NextResponse.redirect(`${appUrl()}/dashboard/connections?result=${result}`);

export const GET = route({ access: "user" }, async ({ user, query }) => {
    if (!(await stateMatches("google", query.get("state")))) return back("expired");
    const code = query.get("code");
    if (!code) return back("cancelled");

    const res = await fetch(`${endpoints.googleOauth()}/token`, {
        method: "POST",
        body: new URLSearchParams({
            code,
            client_id: process.env.GOOGLE_CLIENT_ID || "",
            client_secret: process.env.GOOGLE_CLIENT_SECRET || "",
            redirect_uri: `${appUrl()}/api/auth/google/callback`,
            grant_type: "authorization_code",
        }),
        signal: AbortSignal.timeout(15_000),
    }).catch(() => null);
    if (!res?.ok) return back("failed");
    const token = (await res.json()) as { access_token: string; refresh_token?: string; expires_in?: number };

    let locations;
    try {
        locations = await listLocations(token.access_token);
    } catch (error) {
        console.error("[google] locations", error);
        // The usual cause is that Google has not approved this project for the Business Profile API yet.
        return back("no-access");
    }
    if (locations.length === 0) return back("no-listing");

    const saved = {
        accessToken: encryptSecret(token.access_token),
        ...(token.refresh_token ? { refreshToken: encryptSecret(token.refresh_token) } : {}),
        tokenExpiry: new Date(Date.now() + (token.expires_in || 3600) * 1000),
        isVerified: true,
    };
    for (const account of new Set(locations.map((l) => l.account))) {
        const platform = await prisma.platform.upsert({
            where: { userId_type_extAccountId: { userId: user.id, type: "GOOGLE", extAccountId: account } },
            create: { userId: user.id, type: "GOOGLE", extAccountId: account, accountName: "Google Business Profile", ...saved },
            update: saved,
        });
        for (const l of locations.filter((l) => l.account === account)) {
            const data = {
                name: l.name,
                address: l.address,
                phone: l.phone,
                website: l.website,
                categories: l.categories,
                googleReviewUrl: l.reviewUrl,
            };
            await prisma.location.upsert({
                where: { platformId_externalId: { platformId: platform.id, externalId: l.externalId } },
                create: { platformId: platform.id, externalId: l.externalId, ...data },
                update: data,
            });
        }
    }
    return back("connected");
});
