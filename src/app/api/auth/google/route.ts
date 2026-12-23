import { NextResponse } from "next/server";
import { ApiError, route } from "@/lib/http";
import { appUrl, configured } from "@/lib/env";
import { newState } from "@/lib/oauth-state";

const SCOPES = [
    "https://www.googleapis.com/auth/business.manage",
    "https://www.googleapis.com/auth/userinfo.email",
].join(" ");

export const GET = route({ access: "user" }, async () => {
    if (!configured.google()) throw new ApiError(503, "Connecting Google is not set up yet");
    const params = new URLSearchParams({
        client_id: process.env.GOOGLE_CLIENT_ID!,
        redirect_uri: `${appUrl()}/api/auth/google/callback`,
        response_type: "code",
        scope: SCOPES,
        access_type: "offline",
        prompt: "consent",
        state: await newState("google"),
    });
    return NextResponse.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`);
});
