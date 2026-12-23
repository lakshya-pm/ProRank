import crypto from "crypto";
import { endpoints } from "./env";
import { safeEqual } from "./secrets";

/** Meta signs every webhook with the app secret. Anything without a valid signature is ignored. */
export function signatureValid(rawBody: string, header: string | null): boolean {
    const secret = process.env.META_APP_SECRET;
    if (!secret || !header?.startsWith("sha256=")) return false;
    return safeEqual(crypto.createHmac("sha256", secret).update(rawBody).digest("hex"), header.slice(7));
}

/** Which WhatsApp number to send from. Without one, ProRank's own number is used. */
export interface Account {
    phoneId: string;
    token: string;
}
const ours = (): Account => ({ phoneId: process.env.WHATSAPP_PHONE_NUMBER_ID || "", token: process.env.WHATSAPP_ACCESS_TOKEN || "" });

async function send(to: string, message: object, { phoneId, token }: Account): Promise<boolean> {
    const res = await fetch(`${endpoints.graph()}/${phoneId}/messages`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ messaging_product: "whatsapp", to, ...message }),
        signal: AbortSignal.timeout(15_000),
    }).catch(() => null);
    if (!res?.ok) console.error("[whatsapp] refused", res?.status, (await res?.text())?.slice(0, 300));
    return !!res?.ok;
}

/** Free-form text. WhatsApp allows this only within 24 hours of the person's last message. */
export const sendTextMessage = (to: string, body: string, account = ours()) => send(to, { type: "text", text: { body: body.slice(0, 4000) } }, account);

export const sendImage = (to: string, link: string, caption: string, account = ours()) => send(to, { type: "image", image: { link, caption } }, account);

/** Checks that a number id and token belong together, and says which number it is. */
export async function readNumber({ phoneId, token }: Account): Promise<{ number: string; name: string } | null> {
    const res = await fetch(`${endpoints.graph()}/${encodeURIComponent(phoneId)}?fields=display_phone_number,verified_name`, {
        headers: { Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(15_000),
    }).catch(() => null);
    const data = res?.ok ? await res.json() : null;
    return data?.display_phone_number ? { number: data.display_phone_number, name: data.verified_name || "" } : null;
}

/** Opens a WhatsApp chat. Takes a full number such as +919800000001, or nothing to let the person choose. */
export const chatLink = (number: string, text: string) => `https://wa.me/${number.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
