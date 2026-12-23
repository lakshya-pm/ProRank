import { z } from "zod";
import prisma from "@/lib/prisma";
import { ApiError, route } from "@/lib/http";
import { slugify } from "@/lib/utils";

const body = z.object({
    id: z.string().optional(),
    name: z.string().trim().min(3, "Enter the market's name").max(80),
    localName: z.string().trim().max(80).optional(),
    city: z.string().trim().min(2, "Enter the city").max(60),
    state: z.string().trim().min(2, "Enter the state").max(60),
    description: z.string().trim().max(500).optional(),
    isActive: z.boolean().optional(),
});

export const POST = route({ access: "admin", body }, async ({ body }) => {
    const { id, ...data } = body;
    if (id) {
        await prisma.market.update({ where: { id }, data });
        return {};
    }
    const slug = slugify(data.name);
    if (!slug) throw new ApiError(400, "Write the market's name in English letters");
    if (await prisma.market.findUnique({ where: { slug } })) throw new ApiError(409, "There is already a market with this name");
    await prisma.market.create({ data: { ...data, slug } });
    return { slug };
});
