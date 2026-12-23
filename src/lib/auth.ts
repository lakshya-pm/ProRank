import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import type { User } from "@prisma/client";
import prisma from "./prisma";
import { isProd, jwtSecret } from "./env";

const COOKIE = "prorank-session";
const ISSUER = "prorank";
const DAYS = 30;

const secret = () => new TextEncoder().encode(jwtSecret());

export async function startSession(user: Pick<User, "id" | "sessionVersion">) {
    const token = await new SignJWT({ v: user.sessionVersion })
        .setProtectedHeader({ alg: "HS256" })
        .setSubject(user.id)
        .setIssuer(ISSUER)
        .setIssuedAt()
        .setExpirationTime(`${DAYS}d`)
        .sign(secret());

    (await cookies()).set(COOKIE, token, {
        httpOnly: true,
        secure: isProd() && !process.env.ALLOW_INSECURE_COOKIES,
        sameSite: "lax",
        maxAge: DAYS * 24 * 60 * 60,
        path: "/",
        ...(process.env.COOKIE_DOMAIN ? { domain: process.env.COOKIE_DOMAIN } : {}),
    });
}

export async function endSession() {
    (await cookies()).set(COOKIE, "", {
        path: "/",
        maxAge: 0,
        ...(process.env.COOKIE_DOMAIN ? { domain: process.env.COOKIE_DOMAIN } : {}),
    });
}

/**
 * The signed-in user, read from the database on every request.
 * Role, suspension and "sign out everywhere" take effect at once.
 */
export async function currentUser(): Promise<User | null> {
    const token = (await cookies()).get(COOKIE)?.value;
    if (!token) return null;
    try {
        const { payload } = await jwtVerify(token, secret(), { issuer: ISSUER, algorithms: ["HS256"] });
        if (!payload.sub) return null;
        const user = await prisma.user.findUnique({ where: { id: payload.sub } });
        if (!user || !user.isActive || user.sessionVersion !== payload.v) return null;
        return user;
    } catch {
        return null;
    }
}

export const isAdmin = (user: Pick<User, "role">) => user.role === "ADMIN";
export const isPartner = (user: Pick<User, "role">) =>
    user.role === "FRANCHISE" || user.role === "MASTER_FRANCHISE" || user.role === "ADMIN";
