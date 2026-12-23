import prisma from "./prisma";
import { ApiError } from "./http";
import { jwtSecret } from "./env";
import { hmac } from "./secrets";

/**
 * Counts one use of `key` and refuses once `limit` is passed inside the window.
 * The count lives in the database, so it holds across serverless instances.
 * Keys are hashed, because they can hold an internet address or a phone number.
 */
export async function rateLimit(key: string, limit: number, windowSeconds: number, message?: string) {
    const id = hmac(jwtSecret(), key);
    const rows = await prisma.$queryRaw<{ count: number }[]>`
        INSERT INTO "RateLimit" ("key", "count", "windowStart") VALUES (${id}, 1, now())
        ON CONFLICT ("key") DO UPDATE SET
            "count" = CASE WHEN "RateLimit"."windowStart" < now() - make_interval(secs => ${windowSeconds}::int)
                THEN 1 ELSE "RateLimit"."count" + 1 END,
            "windowStart" = CASE WHEN "RateLimit"."windowStart" < now() - make_interval(secs => ${windowSeconds}::int)
                THEN now() ELSE "RateLimit"."windowStart" END
        RETURNING "count"`;
    if (rows[0].count > limit) throw new ApiError(429, message || "Too many tries. Please wait a few minutes.");
}
