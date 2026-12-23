import { z } from "zod";
import { photo } from "./schemas";

export const postFields = z.object({
    caption: z.string().trim().min(3, "Write something first").max(1500, "Posts can be up to 1,500 characters"),
    hashtags: z.array(z.string().regex(/^[\p{L}\p{M}\p{N}_]+$/u, "Hashtags cannot have spaces or signs").max(50)).max(12),
    platforms: z.array(z.enum(["GOOGLE", "FACEBOOK", "INSTAGRAM"])).max(3),
    imageUrl: photo,
    scheduledFor: z.coerce
        .date()
        .refine((d) => d.getTime() > Date.now(), "Choose a time in the future")
        .refine((d) => d.getTime() < Date.now() + 90 * 86_400_000, "Choose a time in the next 90 days")
        .nullable(),
});
