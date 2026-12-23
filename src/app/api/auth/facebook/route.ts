import { NextResponse } from "next/server";
import { ApiError, route } from "@/lib/http";
import { appUrl, configured } from "@/lib/env";
import { newState } from "@/lib/oauth-state";

const SCOPES = "pages_show_list,pages_read_engagement,pages_manage_posts,instagram_basic,instagram_content_publish";

export const GET = route({ access: "user" }, async () => {
    if (!configured.meta()) throw new ApiError(503, "Connecting Facebook is not set up yet");
    const params = new URLSearchParams({
        client_id: process.env.META_APP_ID!,
        redirect_uri: `${appUrl()}/api/auth/facebook/callback`,
        scope: SCOPES,
        response_type: "code",
        state: await newState("facebook"),
    });
    return NextResponse.redirect(`https://www.facebook.com/v21.0/dialog/oauth?${params}`);
});
