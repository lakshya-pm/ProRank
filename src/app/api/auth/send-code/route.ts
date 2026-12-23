import { z } from "zod";
import { ApiError, route } from "@/lib/http";
import { email, mobile } from "@/lib/schemas";
import { createOtp } from "@/lib/otp";
import { sendOtpSms } from "@/lib/sms";
import { sendOtpEmail } from "@/lib/email";
import { isProd } from "@/lib/env";

const body = z.union([z.object({ phone: mobile }), z.object({ email })], "Enter a valid mobile number or email");

export const POST = route({ access: "public", body }, async ({ body, ip }) => {
    const identifier = "phone" in body ? body.phone : body.email;
    const code = await createOtp(identifier, ip);
    const sent = "phone" in body ? await sendOtpSms(body.phone, code) : await sendOtpEmail(body.email, code);
    if (!sent) {
        // On a developer's own machine there is no SMS or email service, so the code is printed there.
        if (!isProd()) {
            console.log(`Login code for ${identifier}: ${code}`);
            return {};
        }
        throw new ApiError(502, "We could not send the code. Please try again, or use the other sign-in option.");
    }
    return {};
});
