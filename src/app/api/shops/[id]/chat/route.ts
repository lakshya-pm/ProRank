import { z } from "zod";
import prisma from "@/lib/prisma";
import { route } from "@/lib/http";
import { assistant } from "@/lib/assistant";
import { rateLimit } from "@/lib/rate-limit";
import { managedShop } from "@/lib/shops";

export const maxDuration = 60;

export const POST = route(
    { access: "user", body: z.object({ message: z.string().trim().min(1, "Write a message").max(500, "Please keep it shorter") }) },
    async ({ user, params, body }) => {
        const shop = await managedShop(user, params.id);
        await rateLimit(`chat:${user.id}`, 60, 3600);
        const reply = await assistant(shop.id, body.message);
        await prisma.chatMessage.createMany({
            data: [
                { userId: user.id, role: "user", content: body.message },
                { userId: user.id, role: "assistant", content: reply, createdAt: new Date(Date.now() + 1) },
            ],
        });
        return { reply };
    },
);
