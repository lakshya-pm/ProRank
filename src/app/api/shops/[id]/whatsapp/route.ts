import { z } from "zod";
import prisma from "@/lib/prisma";
import { ApiError, route } from "@/lib/http";
import { encryptSecret } from "@/lib/secrets";
import { readNumber } from "@/lib/whatsapp";

const body = z.object({
    phoneId: z.string().trim().regex(/^\d{5,30}$/, "The phone number ID has only digits"),
    /** Only when the number is not in ProRank's own WhatsApp account. */
    token: z.string().trim().max(500).optional(),
});

/** Connects the business's WhatsApp number to its assistant. Done by an admin during setup. */
export const POST = route({ access: "admin", body }, async ({ params, body }) => {
    if (body.phoneId === process.env.WHATSAPP_PHONE_NUMBER_ID) throw new ApiError(400, "That is ProRank's own number");
    const other = await prisma.shop.findUnique({ where: { waPhoneId: body.phoneId } });
    if (other && other.id !== params.id) throw new ApiError(409, `That number already answers for ${other.name}`);
    const number = await readNumber({ phoneId: body.phoneId, token: body.token || process.env.WHATSAPP_ACCESS_TOKEN || "" });
    if (!number) throw new ApiError(400, "WhatsApp did not accept that number and token");
    await prisma.shop.update({
        where: { id: params.id },
        data: { waPhoneId: body.phoneId, waToken: body.token ? encryptSecret(body.token) : null, whatsapp: `+${number.number.replace(/\D/g, "")}`, agentOn: true },
    });
    return number;
});

export const DELETE = route({ access: "admin" }, async ({ params }) => {
    await prisma.shop.update({ where: { id: params.id }, data: { waPhoneId: null, waToken: null, agentOn: false } });
});
