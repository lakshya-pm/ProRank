import crypto from "crypto";
import prisma from "./prisma";
import { jwtSecret } from "./env";
import { hmac, safeEqual } from "./secrets";
import { ApiError } from "./http";
import { rateLimit } from "./rate-limit";

export const OTP_LENGTH = 6;
const VALID_MINUTES = 10;
const MAX_ATTEMPTS = 5;

/** Codes are stored hashed, tied to the phone or email they were sent to. */
const hash = (identifier: string, code: string) => hmac(jwtSecret(), `otp:${identifier}:${code}`);

export async function createOtp(identifier: string, ip: string): Promise<string> {
    await rateLimit(`otp-send:${identifier}`, 5, 3600, "Too many codes sent. Please try again in an hour.");
    await rateLimit(`otp-send-ip:${ip}`, 30, 3600);

    const code = crypto.randomInt(0, 10 ** OTP_LENGTH).toString().padStart(OTP_LENGTH, "0");
    await prisma.$transaction([
        // A new code replaces any earlier one.
        prisma.otp.updateMany({ where: { phone: identifier, used: false }, data: { used: true } }),
        prisma.otp.create({
            data: {
                phone: identifier,
                code: hash(identifier, code),
                expiresAt: new Date(Date.now() + VALID_MINUTES * 60_000),
            },
        }),
    ]);
    return code;
}

export async function checkOtp(identifier: string, code: string, ip: string): Promise<void> {
    await rateLimit(`otp-check-ip:${ip}`, 60, 3600);

    const otp = await prisma.otp.findFirst({
        where: { phone: identifier, used: false, expiresAt: { gt: new Date() } },
        orderBy: { createdAt: "desc" },
    });
    if (!otp) throw new ApiError(401, "This code has expired. Please ask for a new one.");

    // Count the attempt before comparing, so parallel guesses cannot get extra tries.
    const counted = await prisma.otp.updateMany({
        where: { id: otp.id, used: false, attempts: { lt: MAX_ATTEMPTS } },
        data: { attempts: { increment: 1 } },
    });
    if (counted.count === 0) throw new ApiError(401, "Too many wrong tries. Please ask for a new code.");

    if (!safeEqual(otp.code, hash(identifier, code))) throw new ApiError(401, "That code is not right. Please check it.");

    const claimed = await prisma.otp.updateMany({ where: { id: otp.id, used: false }, data: { used: true } });
    if (claimed.count === 0) throw new ApiError(401, "This code was already used. Please ask for a new one.");
}
