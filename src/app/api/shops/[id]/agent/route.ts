import { z } from "zod";
import prisma from "@/lib/prisma";
import { route } from "@/lib/http";
import { answerCustomer } from "@/lib/agent";
import { rateLimit } from "@/lib/rate-limit";
import { managedShop } from "@/lib/shops";

export const maxDuration = 60;

const line = z.object({ from: z.enum(["CUSTOMER", "AI"]), text: z.string().max(1500) });
const body = z.object({
    message: z.string().trim().min(1, "Write a message").max(1000, "Please keep it shorter"),
    history: z.array(line).max(10),
});

/** A practice chat: the same answers customers get on WhatsApp, but nothing is sent or saved. */
export const POST = route({ access: "user", body }, async ({ user, params, body }) => {
    const { id } = await managedShop(user, params.id);
    await rateLimit(`agent-test:${user.id}`, 40, 3600);
    const shop = await prisma.shop.findUniqueOrThrow({ where: { id }, include: { products: { orderBy: { sort: "asc" } } } });
    return { answer: await answerCustomer(shop, body.history, body.message) };
});
