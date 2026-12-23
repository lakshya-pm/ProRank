import crypto from "crypto";
import { endpoints } from "./env";
import { safeEqual } from "./secrets";

/** Meta signs every webhook with the app secret. Anything without a valid signature is ignored. */
export function signatureValid(rawBody: string, header: string | null): boolean {
    const secret = process.env.META_APP_SECRET;
    if (!secret || !header?.startsWith("sha256=")) return false;
    return safeEqual(crypto.createHmac("sha256", secret).update(rawBody).digest("hex"), header.slice(7));
}

/** Free-form text. WhatsApp allows this only within 24 hours of the person's last message. */
export async function sendTextMessage(to: string, body: string): Promise<boolean> {
    const res = await fetch(`${endpoints.graph()}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`, "Content-Type": "application/json" },
        body: JSON.stringify({ messaging_product: "whatsapp", to, type: "text", text: { body: body.slice(0, 4000) } }),
        signal: AbortSignal.timeout(15_000),
    }).catch(() => null);
    if (!res?.ok) console.error("[whatsapp] refused", res?.status, (await res?.text())?.slice(0, 300));
    return !!res?.ok;
}

/** Opens a WhatsApp chat with a 10-digit Indian number. */
export const chatLink = (phone: string, text: string) => `https://wa.me/91${phone}?text=${encodeURIComponent(text)}`;
