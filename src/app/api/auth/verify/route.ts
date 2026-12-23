import { randomUUID } from "crypto";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { ApiError, route } from "@/lib/http";
import { startSession } from "@/lib/auth";
import { checkOtp, OTP_LENGTH } from "@/lib/otp";
import { WELCOME_COINS } from "@/lib/plans";
import { email, mobile } from "@/lib/schemas";

const code = z.string().trim().length(OTP_LENGTH, `The code has ${OTP_LENGTH} digits`);
const body = z.union([z.object({ phone: mobile, code }), z.object({ email, code })], `Enter the ${OTP_LENGTH}-digit code`);

export const POST = route({ access: "public", body }, async ({ body, ip }) => {
    await checkOtp("phone" in body ? body.phone : body.email, body.code, ip);

    let user;
    if ("phone" in body) {
        user = await prisma.user.upsert({
            where: { phone: body.phone },
            create: { phone: body.phone, coinBalance: WELCOME_COINS },
            update: {},
        });
    } else {
        user =
            (await prisma.user.findFirst({ where: { email: body.email, emailVerified: true }, orderBy: { createdAt: "asc" } })) ??
            // The phone column is required, so email accounts hold a placeholder until a number is added.
            (await prisma.user.create({
                data: { phone: `email_${randomUUID()}`, email: body.email, emailVerified: true, coinBalance: WELCOME_COINS },
            }));
    }
    if (!user.isActive) throw new ApiError(403, "This account is paused. Please contact support@prorank.in.");
    await startSession(user);
    return { role: user.role };
});
