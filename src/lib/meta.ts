import type { Platform } from "@prisma/client";
import { endpoints } from "./env";
import { decryptSecret } from "./secrets";
import { absoluteUrl } from "./storage";
import type { PublishResult } from "./publish";

async function post(path: string, token: string, fields: Record<string, string>) {
    const res = await fetch(`${endpoints.graph()}/${path}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: new URLSearchParams(fields),
        signal: AbortSignal.timeout(30_000),
    }).catch(() => null);
    const data = await res?.json().catch(() => null);
    if (!res?.ok || !data?.id) {
        console.error("[meta] refused", path, res?.status, data?.error?.message);
        return { ok: false as const, error: data?.error?.message || "no answer" };
    }
    return { ok: true as const, id: String(data.post_id || data.id) };
}

export async function createFacebookPost(platform: Platform, caption: string, imageUrl?: string | null): Promise<PublishResult> {
    const token = decryptSecret(platform.pageAccessToken);
    if (!platform.pageId || !token) return { ok: false, error: "No Facebook Page is connected" };
    const result = imageUrl
        ? await post(`${platform.pageId}/photos`, token, { url: absoluteUrl(imageUrl), message: caption })
        : await post(`${platform.pageId}/feed`, token, { message: caption });
    return result.ok ? result : { ok: false, error: `Facebook: ${result.error}` };
}

/** Instagram needs a picture, and takes a few seconds to prepare it before it can go live. */
export async function createInstagramPost(platform: Platform, caption: string, imageUrl?: string | null): Promise<PublishResult> {
    if (!imageUrl) return { ok: false, error: "Instagram needs a photo" };
    const token = decryptSecret(platform.accessToken);
    if (!token) return { ok: false, error: "Please connect Instagram again" };

    const container = await post(`${platform.extAccountId}/media`, token, { image_url: absoluteUrl(imageUrl), caption });
    if (!container.ok) return { ok: false, error: `Instagram: ${container.error}` };

    for (let i = 0; i < 12; i++) {
        const res = await fetch(`${endpoints.graph()}/${container.id}?fields=status_code`, {
            headers: { Authorization: `Bearer ${token}` },
            signal: AbortSignal.timeout(10_000),
        }).catch(() => null);
        const status = (await res?.json().catch(() => null))?.status_code;
        if (status === "FINISHED") {
            const live = await post(`${platform.extAccountId}/media_publish`, token, { creation_id: container.id });
            return live.ok ? live : { ok: false, error: `Instagram: ${live.error}` };
        }
        if (status === "ERROR" || status === "EXPIRED") return { ok: false, error: "Instagram could not use this photo" };
        await new Promise((r) => setTimeout(r, 2000));
    }
    return { ok: false, error: "Instagram took too long. Please try again." };
}
