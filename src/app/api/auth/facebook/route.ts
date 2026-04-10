import { NextResponse } from "next/server";

const META_APP_ID = process.env.META_APP_ID!;
const SCOPES = [
    "pages_show_list",
    "pages_read_engagement",
    "pages_manage_posts",
    "pages_read_user_content",
    "instagram_basic",
    "instagram_content_publish",
].join(",");

export async function GET() {
    const redirectUri = `${(process.env.NEXT_PUBLIC_APP_URL || '').trim()}/api/auth/facebook/callback`;

    const params = new URLSearchParams({
        client_id: META_APP_ID,
        redirect_uri: redirectUri,
        scope: SCOPES,
        response_type: "code",
        state: "facebook_oauth_state",
    });

    return NextResponse.redirect(
        `https://www.facebook.com/v21.0/dialog/oauth?${params.toString()}`
    );
}
