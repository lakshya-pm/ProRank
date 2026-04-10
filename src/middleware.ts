// Middleware removed — all auth is handled by individual API routes via getSession()
// This file is intentionally minimal to avoid JWT verification issues on Vercel Edge Runtime
// Dashboard pages handle auth client-side via the layout component

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(_req: NextRequest) {
    return NextResponse.next();
}

export const config = {
    matcher: [],
};
