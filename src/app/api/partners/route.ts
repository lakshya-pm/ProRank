import { z } from "zod";
import prisma from "@/lib/prisma";
import { route } from "@/lib/http";
import { sendPartnerApplication } from "@/lib/email";
import { rateLimit } from "@/lib/rate-limit";
import { email, mobile } from "@/lib/schemas";

const body = z.object({
    name: z.string().trim().min(2, "Enter your name").max(80),
    phone: mobile,
    city: z.string().trim().min(2, "Enter your city or market").max(80),
    email: z.union([z.literal("").transform(() => undefined), email]).optional(),
    about: z.string().trim().max(1000).optional(),
    website: z.string().optional(),
});

export const POST = route({ access: "public", body }, async ({ body, ip }) => {
    if (body.website) return {};
    await rateLimit(`partner:${ip}`, 5, 86_400);
    const { name, phone, city, about } = body;
    await prisma.franchiseApplication.create({ data: { name, phone, city, email: body.email, experience: about } });
    await sendPartnerApplication({ name, phone, city, about, email: body.email });
});
