import prisma from "@/lib/prisma";
import { route } from "@/lib/http";

export const GET = route({ access: "public" }, async ({ params }) => {
    const photo = await prisma.photo.findUnique({ where: { id: params.id } });
    if (!photo) return new Response("Not found", { status: 404 });
    return new Response(new Uint8Array(photo.data), {
        headers: { "Content-Type": photo.mime, "Cache-Control": "public, max-age=31536000, immutable" },
    });
});
