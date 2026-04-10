/**
 * SMS utility — uses Fast2SMS to send OTPs
 * Sign up at https://www.fast2sms.com to get your API key
 */

const FAST2SMS_API_KEY = process.env.FAST2SMS_API_KEY || "";

interface SmsResult {
    success: boolean;
    error?: string;
}

/**
 * Send OTP via Fast2SMS
 * @param phone - 10-digit Indian phone number (no country code)
 * @param otp - The OTP code to send
 */
export async function sendOtpSms(phone: string, otp: string): Promise<SmsResult> {
    if (!FAST2SMS_API_KEY) {
        console.warn("[SMS] FAST2SMS_API_KEY not set — skipping SMS send");
        return { success: false, error: "SMS not configured" };
    }

    try {
        const res = await fetch("https://www.fast2sms.com/dev/bulkV2", {
            method: "POST",
            headers: {
                "authorization": FAST2SMS_API_KEY,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                route: "otp",
                variables_values: otp,
                flash: "0",
                numbers: phone,
            }),
        });

        const data = await res.json();

        if (data.return === true) {
            console.log(`[SMS] OTP sent to ${phone}`);
            return { success: true };
        } else {
            console.error("[SMS] Fast2SMS error:", data.message);
            return { success: false, error: data.message || "SMS delivery failed" };
        }
    } catch (error: any) {
        console.error("[SMS] Send failed:", error?.message || error);
        return { success: false, error: error?.message };
    }
}
