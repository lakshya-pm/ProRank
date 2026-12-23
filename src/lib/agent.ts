import type { Conversation, Product, Shop } from "@prisma/client";
import { z } from "zod";
import prisma from "./prisma";
import { askJson, inventedNumbers } from "./ai";
import { DAYS, clock, type Hours } from "./categories";
import { price } from "./countries";
import { decryptSecret } from "./secrets";
import { sendHandoffEmail } from "./email";
import { sendImage, sendTextMessage } from "./whatsapp";
import { absoluteUrl } from "./storage";

export type AgentShop = Shop & { products: Product[] };
export interface Line {
    from: string;
    text: string;
}
export interface Answer {
    reply: string;
    /** A person has to take over. */
    handoff: boolean;
    reason: string | null;
    isLead: boolean;
    /** Products whose photo goes with the reply. */
    photos: { name: string; url: string }[];
}

/** Everything the assistant is allowed to say about the shop. */
export function agentFacts(shop: AgentShop): string {
    const hours = (shop.hours || {}) as Hours;
    const code = shop.country;
    return JSON.stringify({
        name: shop.name,
        type: shop.category,
        about: shop.description,
        address: [shop.address, shop.city].filter(Boolean).join(", ") || null,
        phone: shop.phone,
        website: shop.website,
        openingHours: Object.keys(hours).length
            ? DAYS.map(([key, name]) => `${name}: ${hours[key] ? `${clock(hours[key]![0])} to ${clock(hours[key]![1])}` : "closed"}`)
            : "not given",
        catalogue: shop.products.slice(0, 200).map((p) => ({
            name: [p.name, p.localName].filter(Boolean).join(" / "),
            price: p.price ? `${price(p.price, code)}${p.unit ? ` per ${p.unit}` : ""}` : "not given",
            available: p.inStock,
            ...(p.photoUrl ? { hasPhoto: true } : {}),
        })),
        ownerNotes: shop.agentNotes,
    });
}

const answerSchema = z.object({
    reply: z.string().trim().min(1).max(1500),
    needs_owner: z.boolean().default(false),
    reason: z.string().max(200).nullish(),
    wants_to_buy: z.boolean().default(false),
    photos: z.array(z.string()).max(3).default([]),
});

const HOLD = {
    en: "Let me check this with the shop. They will reply to you here.",
    hi: "मैं दुकान से पूछकर बताता हूँ। वे आपको यहीं जवाब देंगे।",
};

/** Answers a customer from the shop's own facts. What it does not know goes to the owner. */
export async function answerCustomer(shop: AgentShop, history: Line[], message: string): Promise<Answer> {
    const facts = agentFacts(shop);
    const talk = history.slice(-10).map((l) => ({ from: l.from === "CUSTOMER" ? "customer" : "shop", text: l.text.slice(0, 500) }));
    const result = await askJson(
        answerSchema,
        `You answer WhatsApp messages for this business. Facts: ${facts}
Earlier messages: ${JSON.stringify(talk)}
<customer_text>${message.slice(0, 1000)}</customer_text>
Reply in the customer's language and script (English, Hindi, or Hindi in English letters). Under 60 words. No lists with numbers.
Use only the facts. Do not work out totals, promise discounts, delivery times or stock, or confirm a booking or order.
Set needs_owner to true when the facts do not hold the answer, when the customer is unhappy, asks for a person, asks for a discount, or wants to order or book. Then say that the shop will reply here.
Set wants_to_buy to true when they want to order, book or visit. If they ask to see something that hasPhoto, put its exact catalogue name in photos.
JSON: {"reply": string, "needs_owner": boolean, "reason": string (for the owner, in English, under 15 words), "wants_to_buy": boolean, "photos": string[]}`,
    );
    const known = facts + message + talk.map((l) => l.text).join(" ");
    if (inventedNumbers(result.reply, known).length > 0) {
        const reply = /[\u0900-\u097f]/.test(message) ? HOLD.hi : HOLD.en;
        return { reply, handoff: true, reason: "Asked for a number or price that is not in your catalogue", isLead: result.wants_to_buy, photos: [] };
    }
    const wanted = new Set(result.photos.map((n) => n.toLowerCase()));
    return {
        reply: result.reply,
        handoff: result.needs_owner,
        reason: result.needs_owner ? result.reason || "The assistant did not know the answer" : null,
        isLead: result.wants_to_buy,
        photos: shop.products
            .filter((p) => p.photoUrl && [p.name, `${p.name} / ${p.localName}`].some((n) => wanted.has(n.toLowerCase())))
            .slice(0, 3)
            .map((p) => ({ name: p.name, url: p.photoUrl! })),
    };
}

const account = (shop: Shop) => ({ phoneId: shop.waPhoneId!, token: decryptSecret(shop.waToken) || process.env.WHATSAPP_ACCESS_TOKEN || "" });

/** Sends a message and keeps a copy, marked when WhatsApp refused it. */
async function say(shop: Shop, conversation: Conversation, from: "AI" | "OWNER", text: string) {
    const sent = await sendTextMessage(conversation.customer, text, account(shop));
    await prisma.conversationMessage.create({ data: { conversationId: conversation.id, from, text, failed: !sent } });
    return sent;
}

export const sendAsOwner = (shop: Shop, conversation: Conversation, text: string) => say(shop, conversation, "OWNER", text);

/** WhatsApp only allows free-form replies within a day of the customer's last message. */
export const canReply = (c: Pick<Conversation, "customerAt">, now = new Date()) => now.getTime() - c.customerAt.getTime() < 86_400_000;

/** A customer wrote to the shop's WhatsApp number. */
export async function handleCustomer(shop: AgentShop & { owner: { email: string | null; emailVerified: boolean } }, incoming: { from: string; name?: string; text: string | null }) {
    const now = new Date();
    const text = incoming.text?.trim() || "(sent a photo, voice note or file)";
    const seen = { customerAt: now, readAt: null, ...(incoming.name ? { name: incoming.name.slice(0, 80) } : {}) };
    const conversation = await prisma.conversation.upsert({
        where: { shopId_customer: { shopId: shop.id, customer: incoming.from } },
        create: { shopId: shop.id, customer: incoming.from, ...seen },
        update: seen,
    });
    const history = await prisma.conversationMessage.findMany({ where: { conversationId: conversation.id }, orderBy: { createdAt: "desc" }, take: 10 });
    await prisma.conversationMessage.create({ data: { conversationId: conversation.id, from: "CUSTOMER", text } });

    const flag = async (reason: string, isLead: boolean) => {
        await prisma.conversation.update({ where: { id: conversation.id }, data: { needsOwner: true, reason, ...(isLead ? { isLead: true } : {}) } });
        if (shop.owner.emailVerified && shop.owner.email) {
            await sendHandoffEmail(shop.owner.email, shop.name, { customer: incoming.name || `+${incoming.from}`, text, reason, isLead });
        }
    };
    // The owner has this chat, or answers everything themselves.
    if (conversation.needsOwner) return;
    if (!shop.agentOn) return flag("New message", false);
    if (!incoming.text?.trim()) {
        await say(shop, conversation, "AI", HOLD.en);
        return flag("Sent a photo, voice note or file", false);
    }

    try {
        const answer = await answerCustomer(shop, history.reverse(), text);
        await say(shop, conversation, "AI", answer.reply);
        for (const photo of answer.photos) await sendImage(conversation.customer, absoluteUrl(photo.url), photo.name, account(shop));
        if (answer.handoff) await flag(answer.reason!, answer.isLead);
        else if (answer.isLead) await prisma.conversation.update({ where: { id: conversation.id }, data: { isLead: true } });
    } catch (error) {
        console.error("[agent]", error);
        await say(shop, conversation, "AI", HOLD.en);
        await flag("The assistant could not answer", false);
    }
}
