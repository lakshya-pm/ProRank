import { z } from "zod";
import prisma from "@/lib/prisma";
import { ApiError, route } from "@/lib/http";
import { isProd } from "@/lib/env";
import { checkOtp, createOtp } from "@/lib/otp";
import { email, mobile } from "@/lib/schemas";
import { sendOtpSms } from "@/lib/sms";
import { sendOtpEmail } from "@/lib/email";

const code = z.string().trim().max(10).optional();
const body = z.union([z.object({ phone: mobile, code }), z.object({ email, code })], "Enter a valid mobile number or email");

/** Adds or changes a sign-in phone or email. The new one has to be proved with a code before anything changes. */
export const POST = route({ access: "user", body }, async ({ user, body, ip }) => {
    const value = "phone" in body ? body.phone : body.email;
    // Tied to this account, so a login code cannot be used here or the other way round.
    const key = `${user.id}:${value}`;

    if (!body.code) {
        const otp = await createOtp(key, ip);
        const sent = "phone" in body ? await sendOtpSms(body.phone, otp) : await sendOtpEmail(body.email, otp);
        if (!sent && isProd()) throw new ApiError(502, "We could not send the code. Please try again.");
        if (!sent) console.log(`Code to confirm ${value}: ${otp}`);
        return { sent: true };
    }

    await checkOtp(key, body.code, ip);
    const taken =
        "phone" in body
            ? await prisma.user.findUnique({ where: { phone: body.phone } })
            : await prisma.user.findFirst({ where: { email: body.email, emailVerified: true } });
    if (taken && taken.id !== user.id) throw new ApiError(409, "Another ProRank account already uses this. Sign in with it instead.");
    await prisma.user.update({
        where: { id: user.id },
        data: "phone" in body ? { phone: body.phone } : { email: body.email, emailVerified: true },
    });
    return { saved: true };
});
