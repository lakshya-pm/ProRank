import prisma from "@/lib/prisma";
import { ApiError, route } from "@/lib/http";
import { handleCustomer } from "@/lib/agent";
import { assistant } from "@/lib/assistant";
import { activePlan } from "@/lib/billing";
import { appUrl } from "@/lib/env";
import { PLANS } from "@/lib/plans";
import { safeEqual } from "@/lib/secrets";
import { rateLimit } from "@/lib/rate-limit";
import { indianMobile } from "@/lib/utils";
import { sendTextMessage, signatureValid } from "@/lib/whatsapp";

export const maxDuration = 60;

/** Meta calls this once, when the webhook is set up. */
export const GET = route({ access: "public" }, async ({ query }) => {
    const expected = process.env.WHATSAPP_VERIFY_TOKEN || "";
    const ok = query.get("hub.mode") === "subscribe" && expected && safeEqual(expected, query.get("hub.verify_token") || "");
    if (!ok) throw new ApiError(403, "Not allowed");
    return new Response(query.get("hub.challenge") || "", { headers: { "Content-Type": "text/plain" } });
});

interface Incoming {
    id: string;
    from: string;
    text?: { body?: string };
    interactive?: { button_reply?: { title?: string } };
}

/**
 * Every WhatsApp message arrives here. Messages to a business's own number are from its customers.
 * Messages to ProRank's number are from owners, recognised by the number they sign in with.
 */
export const POST = route({ access: "public" }, async ({ req }) => {
    const raw = await req.text();
    if (!signatureValid(raw, req.headers.get("x-hub-signature-256"))) throw new ApiError(401, "Not allowed");
    const value = JSON.parse(raw).entry?.[0]?.changes?.[0]?.value;
    const message: Incoming | undefined = value?.messages?.[0];
    if (!message?.from || !message.id) return {};

    try {
        // Meta sends the same message again when an answer is slow. Handle each one once.
        await rateLimit(`wa-message:${message.id}`, 1, 86_400);
        await rateLimit(`wa-from:${value.metadata?.phone_number_id}:${message.from}`, 60, 3600);
    } catch {
        return {};
    }
    const text = message.text?.body || message.interactive?.button_reply?.title || "";

    const phoneId: string = value.metadata?.phone_number_id || "";
    if (phoneId && phoneId !== process.env.WHATSAPP_PHONE_NUMBER_ID) {
        const business = await prisma.shop.findUnique({
            where: { waPhoneId: phoneId },
            include: { products: { orderBy: { sort: "asc" } }, owner: { select: { email: true, emailVerified: true, isActive: true } } },
        });
        if (!business?.isActive || !business.owner.isActive) return {};
        const { agent } = PLANS[(await activePlan(business.ownerId)).id];
        const name = value.contacts?.[0]?.profile?.name;
        await handleCustomer({ ...business, agentOn: business.agentOn && agent }, { from: message.from, name, text });
        return {};
    }

    const phone = indianMobile(message.from);
    const user = phone && (await prisma.user.findUnique({ where: { phone } }));
    const shop = user && user.isActive && (await prisma.shop.findFirst({ where: { ownerId: user.id }, orderBy: { createdAt: "asc" } }));

    let reply: string;
    if (!shop) reply = `This number has no business on ProRank yet. Sign in at ${appUrl()}/login with this number to add yours.`;
    else if (!text.trim()) reply = "I can only read text messages for now. Say “help” to see what I can do.";
    else {
        try {
            reply = await assistant(shop.id, text);
        } catch (error) {
            if (!(error instanceof ApiError)) console.error("[whatsapp]", error);
            reply = error instanceof ApiError ? error.message : "Something went wrong on our side. Please try again.";
        }
    }
    await sendTextMessage(message.from, reply);
    return {};
});
