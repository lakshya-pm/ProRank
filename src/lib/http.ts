import { NextRequest, NextResponse } from "next/server";
import type { User } from "@prisma/client";
import { ZodError, type ZodType } from "zod";
import { currentUser, isAdmin, isPartner } from "./auth";
import { safeEqual } from "./secrets";

/** An error whose message is safe to show to the person using the app. */
export class ApiError extends Error {
    constructor(
        public status: number,
        message: string,
    ) {
        super(message);
    }
}

type Access = "public" | "user" | "partner" | "admin" | "cron";

interface Context<B, A extends Access> {
    req: NextRequest;
    params: Record<string, string>;
    query: URLSearchParams;
    body: B;
    ip: string;
    user: A extends "public" | "cron" ? null : User;
}

export function clientIp(req: NextRequest): string {
    return req.headers.get("x-forwarded-for")?.split(",")[0].trim() || req.headers.get("x-real-ip") || "unknown";
}

function checkOrigin(req: NextRequest) {
    if (req.method === "GET" || req.method === "HEAD") return;
    const origin = req.headers.get("origin");
    if (!origin) return;
    const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
    let from = "";
    try {
        from = new URL(origin).host;
    } catch {}
    if (from !== host) throw new ApiError(403, "This request came from another site");
}

function checkCron(req: NextRequest) {
    const expected = process.env.CRON_SECRET;
    const given = (req.headers.get("authorization") || "").replace(/^Bearer /, "");
    if (!expected || !safeEqual(expected, given)) throw new ApiError(401, "Not allowed");
}

/**
 * Wraps a route: who may call it, what the body must look like, and how errors are reported.
 * Unexpected errors are logged and never shown to the caller.
 */
export function route<B = undefined, A extends Access = "user">(
    options: { access: A; body?: ZodType<B> },
    handler: (ctx: Context<B, A>) => Promise<object | Response | void>,
) {
    return async (req: NextRequest, segment: { params: Promise<Record<string, string>> }) => {
        try {
            let user: User | null = null;
            if (options.access === "cron") checkCron(req);
            else checkOrigin(req);

            if (options.access !== "public" && options.access !== "cron") {
                user = await currentUser();
                if (!user) throw new ApiError(401, "Please sign in");
                if (options.access === "admin" && !isAdmin(user)) throw new ApiError(403, "Only admins can do this");
                if (options.access === "partner" && !isPartner(user)) {
                    throw new ApiError(403, "Only partners can do this");
                }
            }

            let body = undefined as B;
            if (options.body) {
                const raw = await req.json().catch(() => {
                    throw new ApiError(400, "The request was not valid");
                });
                body = options.body.parse(raw);
            }

            const result = await handler({
                req,
                params: (await segment?.params) || {},
                query: req.nextUrl.searchParams,
                body,
                ip: clientIp(req),
                user: user as Context<B, A>["user"],
            });
            if (result instanceof Response) return result;
            return NextResponse.json({ success: true, ...result });
        } catch (error) {
            if (error instanceof ApiError) {
                return NextResponse.json({ success: false, error: error.message }, { status: error.status });
            }
            if (error instanceof ZodError) {
                const first = error.issues[0];
                return NextResponse.json(
                    { success: false, error: first?.message || "Please check the form", field: first?.path.join(".") },
                    { status: 400 },
                );
            }
            console.error(`[${req.method} ${req.nextUrl.pathname}]`, error);
            return NextResponse.json(
                { success: false, error: "Something went wrong on our side. Please try again." },
                { status: 500 },
            );
        }
    };
}
