import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { route } from "@/lib/http";
import { appUrl, endpoints } from "@/lib/env";
import { encryptSecret } from "@/lib/secrets";
import { stateMatches } from "@/lib/oauth-state";

const back = (result: string) => NextResponse.redirect(`${appUrl()}/dashboard/connections?result=${result}`);

async function graph(path: string, params: Record<string, string>) {
    const res = await fetch(`${endpoints.graph()}/${path}?${new URLSearchParams(params)}`, {
        signal: AbortSignal.timeout(15_000),
    }).catch(() => null);
    return res?.ok ? res.json() : null;
}

interface Page {
    id: string;
    name: string;
    access_token: string;
    instagram_business_account?: { id: string; username?: string };
}

export const GET = route({ access: "user" }, async ({ user, query }) => {
    if (!(await stateMatches("facebook", query.get("state")))) return back("expired");
    const code = query.get("code");
    if (!code) return back("cancelled");

    const app = { client_id: process.env.META_APP_ID || "", client_secret: process.env.META_APP_SECRET || "" };
    const short = await graph("oauth/access_token", { ...app, redirect_uri: `${appUrl()}/api/auth/facebook/callback`, code });
    if (!short?.access_token) return back("failed");
    const long = await graph("oauth/access_token", {
        ...app,
        grant_type: "fb_exchange_token",
        fb_exchange_token: short.access_token,
    });
    const token: string = long?.access_token || short.access_token;
    const tokenExpiry = new Date(Date.now() + (long?.expires_in || 60 * 86_400) * 1000);

    const pages: Page[] =
        (await graph("me/accounts", { fields: "id,name,access_token,instagram_business_account{id,username}", access_token: token }))
            ?.data || [];
    if (pages.length === 0) return back("no-page");

    // One shop, one page: the first page the owner ticked.
    const page = pages[0];
    const facebook = {
        accessToken: encryptSecret(token),
        tokenExpiry,
        accountName: page.name,
        pageId: page.id,
        pageAccessToken: encryptSecret(page.access_token),
        isVerified: true,
    };
    await prisma.platform.upsert({
        where: { userId_type_extAccountId: { userId: user.id, type: "FACEBOOK", extAccountId: page.id } },
        create: { userId: user.id, type: "FACEBOOK", extAccountId: page.id, ...facebook },
        update: facebook,
    });
    const instagram = page.instagram_business_account;
    if (instagram) {
        const data = {
            accessToken: encryptSecret(page.access_token),
            tokenExpiry,
            accountName: instagram.username || "Instagram",
            isVerified: true,
        };
        await prisma.platform.upsert({
            where: { userId_type_extAccountId: { userId: user.id, type: "INSTAGRAM", extAccountId: instagram.id } },
            create: { userId: user.id, type: "INSTAGRAM", extAccountId: instagram.id, ...data },
            update: data,
        });
    }
    return back("connected");
});
