import { configured, endpoints } from "./env";

/** Sends a login code by SMS through Fast2SMS. */
export async function sendOtpSms(phone: string, otp: string): Promise<boolean> {
    if (!configured.sms()) return false;
    try {
        const res = await fetch(`${endpoints.fast2sms()}/dev/bulkV2`, {
            method: "POST",
            headers: { authorization: process.env.FAST2SMS_API_KEY!, "Content-Type": "application/json" },
            body: JSON.stringify({ route: "otp", variables_values: otp, flash: "0", numbers: phone }),
            signal: AbortSignal.timeout(15_000),
        });
        const data = await res.json();
        if (data.return === true) return true;
        console.error("[sms] refused:", data.message);
    } catch (error) {
        console.error("[sms] failed:", error);
    }
    return false;
}
