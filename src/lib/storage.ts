import crypto from "crypto";
import sharp from "sharp";
import prisma from "./prisma";
import { appUrl, configured, endpoints } from "./env";
import { ApiError } from "./http";

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

/**
 * Saves a photo and returns its public address.
 * Every photo is re-encoded: that shrinks it, removes the GPS location phones add, and rejects files that are not pictures.
 * JPEG, because Instagram and Google do not accept WebP.
 */
export async function savePhoto(userId: string, input: Buffer): Promise<string> {
    let data: Buffer;
    try {
        data = await sharp(input, { limitInputPixels: 60_000_000 })
            .rotate()
            .resize(1200, 1200, { fit: "inside", withoutEnlargement: true })
            .flatten({ background: "#ffffff" })
            .jpeg({ quality: 78, mozjpeg: true })
            .toBuffer();
    } catch {
        throw new ApiError(400, "That file is not a photo we can read. Use a JPG or PNG.");
    }

    if (configured.cloudinary()) {
        const timestamp = Math.floor(Date.now() / 1000);
        const folder = "prorank";
        const signature = crypto
            .createHash("sha1")
            .update(`folder=${folder}&timestamp=${timestamp}${process.env.CLOUDINARY_API_SECRET}`)
            .digest("hex");
        const form = new FormData();
        form.set("file", new Blob([new Uint8Array(data)], { type: "image/jpeg" }), "photo.jpg");
        form.set("api_key", process.env.CLOUDINARY_API_KEY!);
        form.set("timestamp", String(timestamp));
        form.set("folder", folder);
        form.set("signature", signature);
        const res = await fetch(`${endpoints.cloudinary()}/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload`, {
            method: "POST",
            body: form,
            signal: AbortSignal.timeout(30_000),
        }).catch(() => null);
        if (!res?.ok) {
            console.error("[photos] upload refused", res?.status);
            throw new ApiError(502, "The photo could not be saved. Please try again.");
        }
        return ((await res.json()) as { secure_url: string }).secure_url;
    }

    const photo = await prisma.photo.create({ data: { userId, mime: "image/jpeg", data: new Uint8Array(data) } });
    return `/api/photos/${photo.id}`;
}

/** Google and Meta fetch pictures themselves, so they need the full address. */
export function absoluteUrl(url: string): string {
    return url.startsWith("/") ? `${appUrl()}${url}` : url;
}

/** Only our own photos can be attached to shops, products and posts. */
export function isOwnPhoto(url: string): boolean {
    if (/^\/api\/photos\/[a-z0-9]+$/i.test(url)) return true;
    const cloud = process.env.CLOUDINARY_CLOUD_NAME;
    return !!cloud && url.startsWith(`https://res.cloudinary.com/${cloud}/image/upload/`);
}
