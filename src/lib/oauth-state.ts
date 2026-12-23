import crypto from "crypto";
import { cookies } from "next/headers";
import { isProd } from "./env";
import { safeEqual } from "./secrets";

/** Ties the answer from Google or Meta to the browser that asked, so nobody can attach their account to someone else's. */
export async function newState(provider: string): Promise<string> {
    const state = crypto.randomBytes(24).toString("base64url");
    (await cookies()).set(`oauth-${provider}`, state, {
        httpOnly: true,
        secure: isProd() && !process.env.ALLOW_INSECURE_COOKIES,
        sameSite: "lax",
        maxAge: 600,
        path: "/api/auth",
    });
    return state;
}

export async function stateMatches(provider: string, given: string | null): Promise<boolean> {
    const jar = await cookies();
    const expected = jar.get(`oauth-${provider}`)?.value;
    jar.set(`oauth-${provider}`, "", { path: "/api/auth", maxAge: 0 });
    return !!expected && !!given && safeEqual(expected, given);
}
