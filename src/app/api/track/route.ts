import { z } from "zod";
import prisma from "@/lib/prisma";
import { route } from "@/lib/http";
import { countEvent, EVENTS } from "@/lib/shops";
import { rateLimit } from "@/lib/rate-limit";
import { currentUser } from "@/lib/auth";

const BOT = /bot|crawl|spider|preview|headless|lighthouse|facebookexternalhit|whatsapp\//i;

/** Counts a QR scan or a tap on the review button. The owner's own visits are left out, so the numbers they see are real. */
export const POST = route(
    { access: "public", body: z.object({ shop: z.string().max(40), type: z.enum(EVENTS) }) },
    async ({ req, body, ip }) => {
        if (BOT.test(req.headers.get("user-agent") || "")) return {};
        const shop = await prisma.shop.findFirst({ where: { id: body.shop, isActive: true }, select: { id: true, ownerId: true } });
        if (!shop) return {};
        const user = await currentUser();
        if (user && (user.id === shop.ownerId || user.role !== "USER")) return {};
        try {
            // One visitor counts at most 5 times per hour for each kind of tap.
            await rateLimit(`track:${ip}:${shop.id}:${body.type}`, 5, 3600);
        } catch {
            return {};
        }
        await countEvent(shop.id, body.type);
        return {};
    },
);
