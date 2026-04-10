import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const JWT_SECRET = new TextEncoder().encode(
    process.env.JWT_SECRET || "prorank-secret"
);

export interface JWTPayload {
    userId: string;
    phone?: string;
    role: string;
}

export async function signToken(payload: JWTPayload): Promise<string> {
    return new SignJWT(payload as unknown as Record<string, unknown>)
        .setProtectedHeader({ alg: "HS256" })
        .setIssuedAt()
        .setExpirationTime("30d")
        .sign(JWT_SECRET);
}

export async function verifyToken(token: string): Promise<JWTPayload | null> {
    try {
        const { payload } = await jwtVerify(token, JWT_SECRET);
        return payload as unknown as JWTPayload;
    } catch {
        return null;
    }
}

export async function getSession(): Promise<JWTPayload | null> {
    const cookieStore = await cookies();
    const token = cookieStore.get("prorank-token")?.value;
    if (!token) return null;
    return verifyToken(token);
}

export async function setSession(payload: JWTPayload): Promise<string> {
    const token = await signToken(payload);
    const cookieStore = await cookies();
    const isProd = process.env.NODE_ENV === "production";
    cookieStore.set("prorank-token", token, {
        httpOnly: true,
        secure: isProd,
        sameSite: "lax",
        maxAge: 30 * 24 * 60 * 60, // 30 days
        path: "/",
        ...(isProd ? { domain: ".prorank.in" } : {}),
    });
    return token;
}

/** Set session cookie on a NextResponse (for use in API route handlers) */
export async function createSession(userId: string, role: string, res: NextResponse) {
    const token = await signToken({ userId, role });
    const isProd = process.env.NODE_ENV === "production";
    res.cookies.set("prorank-token", token, {
        httpOnly: true,
        secure: isProd,
        sameSite: "lax",
        maxAge: 30 * 24 * 60 * 60,
        path: "/",
        ...(isProd ? { domain: ".prorank.in" } : {}),
    });
    return token;
}

export async function clearSession() {
    const cookieStore = await cookies();
    cookieStore.delete("prorank-token");
}
