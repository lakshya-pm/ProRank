/**
 * WhatsApp Cloud API Helper Library
 * Handles all communication with Meta's WhatsApp Business API
 */

const PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID!;
const ACCESS_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN!;
const API_BASE = `https://graph.facebook.com/v21.0/${PHONE_NUMBER_ID}`;

interface WhatsAppResponse {
    success: boolean;
    messageId?: string;
    error?: string;
}

async function callWhatsAppAPI(payload: object): Promise<WhatsAppResponse> {
    try {
        const res = await fetch(`${API_BASE}/messages`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${ACCESS_TOKEN}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                messaging_product: "whatsapp",
                ...payload,
            }),
        });

        const data = await res.json();

        if (data.messages?.[0]?.id) {
            return { success: true, messageId: data.messages[0].id };
        }

        console.error("[WhatsApp] API error:", JSON.stringify(data));
        return { success: false, error: data.error?.message || "Unknown error" };
    } catch (err: any) {
        console.error("[WhatsApp] Network error:", err.message);
        return { success: false, error: err.message };
    }
}

/**
 * Send a plain text message
 */
export async function sendTextMessage(to: string, text: string): Promise<WhatsAppResponse> {
    return callWhatsAppAPI({
        to,
        type: "text",
        text: { body: text },
    });
}

/**
 * Send an image message with optional caption
 */
export async function sendImageMessage(
    to: string,
    imageUrl: string,
    caption?: string
): Promise<WhatsAppResponse> {
    return callWhatsAppAPI({
        to,
        type: "image",
        image: {
            link: imageUrl,
            ...(caption ? { caption } : {}),
        },
    });
}

/**
 * Send interactive button message (max 3 buttons)
 */
export async function sendButtonMessage(
    to: string,
    bodyText: string,
    buttons: { id: string; title: string }[],
    headerText?: string
): Promise<WhatsAppResponse> {
    return callWhatsAppAPI({
        to,
        type: "interactive",
        interactive: {
            type: "button",
            ...(headerText ? { header: { type: "text", text: headerText } } : {}),
            body: { text: bodyText },
            action: {
                buttons: buttons.slice(0, 3).map((btn) => ({
                    type: "reply",
                    reply: { id: btn.id, title: btn.title.slice(0, 20) },
                })),
            },
        },
    });
}

/**
 * Send interactive list message
 */
export async function sendListMessage(
    to: string,
    bodyText: string,
    buttonText: string,
    sections: { title: string; rows: { id: string; title: string; description?: string }[] }[]
): Promise<WhatsAppResponse> {
    return callWhatsAppAPI({
        to,
        type: "interactive",
        interactive: {
            type: "list",
            body: { text: bodyText },
            action: {
                button: buttonText.slice(0, 20),
                sections,
            },
        },
    });
}

/**
 * Send OTP via WhatsApp text message
 * (Uses a simple text message — no template needed for user-initiated conversations)
 * For proactive OTPs, we use a plain text since auth templates need separate approval
 */
export async function sendOtpMessage(to: string, otp: string): Promise<WhatsAppResponse> {
    const text = `🔐 *ProRank Verification*\n\nYour login code is: *${otp}*\n\nThis code expires in 10 minutes. Do not share it with anyone.`;
    return sendTextMessage(to, text);
}

/**
 * Mark a message as read
 */
export async function markAsRead(messageId: string): Promise<void> {
    try {
        await fetch(`${API_BASE}/messages`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${ACCESS_TOKEN}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                messaging_product: "whatsapp",
                status: "read",
                message_id: messageId,
            }),
        });
    } catch (err) {
        console.error("[WhatsApp] Mark read failed:", err);
    }
}
