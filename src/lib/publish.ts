import prisma from "./prisma";
import { ApiError } from "./http";
import { createGooglePost, googleToken, locationPath } from "./google";
import { createFacebookPost, createInstagramPost } from "./meta";

export type PublishResult = { ok: true; id: string } | { ok: false; error: string };

/**
 * Sends a post to the platforms it was written for and records what really happened on each.
 * A post counts as posted only when at least one platform accepted it. Platforms that already have it are skipped.
 */
export async function publishPost(postId: string): Promise<{ posted: string[]; failed: { platform: string; error: string }[] }> {
    // Claim the post, so a double tap or an overlapping job cannot publish it twice.
    const claimed = await prisma.post.updateMany({
        where: { id: postId, status: { in: ["DRAFT", "SCHEDULED", "FAILED"] } },
        data: { status: "PENDING" },
    });
    if (claimed.count === 0) throw new ApiError(409, "This post was already sent");

    const post = await prisma.post.findUniqueOrThrow({
        where: { id: postId },
        include: { shop: { include: { location: { include: { platform: true } } } } },
    });
    const done = { ...((post.externalIds as Record<string, string> | null) || {}) };
    const failed: { platform: string; error: string }[] = [];
    const text = [post.caption, post.hashtags.map((h) => `#${h}`).join(" ")].filter(Boolean).join("\n\n");

    try {
        for (const name of post.platforms) {
            if (done[name]) continue;
            let result: PublishResult;
            if (name === "GOOGLE") {
                const location = post.shop?.location;
                const token = location && (await googleToken(location.platform));
                result = !location
                    ? { ok: false, error: "Google is not connected to this shop" }
                    : !token
                      ? { ok: false, error: "Please connect Google again" }
                      : // Google does not use hashtags, so it gets the caption alone.
                        await createGooglePost(token, locationPath(location.platform, location.externalId), post.caption, post.imageUrl);
            } else {
                const platform = await prisma.platform.findFirst({
                    where: { userId: post.shop?.ownerId || post.userId, type: name === "FACEBOOK" ? "FACEBOOK" : "INSTAGRAM" },
                    orderBy: { connectedAt: "desc" },
                });
                result = !platform
                    ? { ok: false, error: `${name === "FACEBOOK" ? "Facebook" : "Instagram"} is not connected` }
                    : name === "FACEBOOK"
                      ? await createFacebookPost(platform, text, post.imageUrl)
                      : await createInstagramPost(platform, text, post.imageUrl);
            }
            if (result.ok) done[name] = result.id;
            else failed.push({ platform: name, error: result.error });
        }
    } catch (error) {
        console.error("[publish]", error);
        failed.push({ platform: "ALL", error: "Something went wrong while posting" });
    }

    const posted = Object.keys(done);
    await prisma.post.update({
        where: { id: postId },
        data: {
            status: posted.length > 0 ? "POSTED" : "FAILED",
            postedAt: posted.length > 0 ? new Date() : null,
            externalIds: done,
            error: failed.map((f) => f.error).join(". ") || null,
        },
    });
    return { posted, failed };
}
