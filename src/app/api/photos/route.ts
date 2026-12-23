import { ApiError, route } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { MAX_UPLOAD_BYTES, savePhoto } from "@/lib/storage";

export const POST = route({ access: "user" }, async ({ req, user }) => {
    await rateLimit(`photo:${user.id}`, 100, 3600, "That is a lot of photos. Please continue in an hour.");
    if (Number(req.headers.get("content-length") || 0) > MAX_UPLOAD_BYTES + 100_000) {
        throw new ApiError(413, "Photos can be up to 8 MB");
    }
    const file = (await req.formData().catch(() => null))?.get("file");
    if (!(file instanceof File)) throw new ApiError(400, "Choose a photo");
    if (file.size > MAX_UPLOAD_BYTES) throw new ApiError(413, "Photos can be up to 8 MB");
    return { url: await savePhoto(user.id, Buffer.from(await file.arrayBuffer())) };
});
