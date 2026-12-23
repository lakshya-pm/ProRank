import { z } from "zod";
import prisma from "@/lib/prisma";
import { ApiError, route } from "@/lib/http";
import { canReply, sendAsOwner } from "@/lib/agent";
import { managedShop } from "@/lib/shops";

const body = z.discriminatedUnion("action", [
    z.object({ action: z.literal("reply"), text: z.string().trim().min(1, "Write a reply first").max(3000) }),
    z.object({ action: z.literal("handback") }),
    z.object({ action: z.literal("take") }),
    z.object({ action: z.literal("read") }),
]);

/** What the owner can do with a customer's chat: answer it, take it over, or give it back to the assistant. */
export const POST = route({ access: "user", body }, async ({ user, params, body }) => {
    const conversation = await prisma.conversation.findUnique({ where: { id: params.id } });
    if (!conversation) throw new ApiError(404, "We could not find that chat");
    const shop = await managedShop(user, conversation.shopId);
    const set = (data: object) => prisma.conversation.update({ where: { id: conversation.id }, data });

    if (body.action === "read") return void (await set({ readAt: new Date() }));
    if (body.action === "handback") return void (await set({ needsOwner: false, reason: null }));
    if (body.action === "take") return void (await set({ needsOwner: true, reason: "You took over this chat" }));

    if (!shop.waPhoneId) throw new ApiError(409, "WhatsApp is not connected");
    if (!canReply(conversation)) {
        throw new ApiError(409, "WhatsApp only allows replies within 24 hours of the customer's last message. Call them, or write from your phone.");
    }
    if (!(await sendAsOwner(shop, conversation, body.text))) throw new ApiError(502, "WhatsApp did not accept the message. Please try again.");
    await set({ needsOwner: true, reason: "You took over this chat", readAt: new Date() });
});
