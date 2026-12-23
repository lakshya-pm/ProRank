import type { User } from "@prisma/client";
import prisma from "@/lib/prisma";
import { ApiError, route } from "@/lib/http";
import { postFields } from "@/lib/post-schema";
import { publishPost } from "@/lib/publish";
import { managedShop } from "@/lib/shops";

export const maxDuration = 60;

async function ownPost(user: User, id: string) {
    const post = await prisma.post.findUnique({ where: { id } });
    if (!post || (!post.shopId && post.userId !== user.id)) throw new ApiError(404, "We could not find that post");
    if (post.shopId) await managedShop(user, post.shopId);
    return post;
}

/** Publishes the post now. */
export const POST = route({ access: "user" }, async ({ user, params }) => {
    const post = await ownPost(user, params.id);
    if (post.platforms.length === 0) throw new ApiError(400, "Choose where to post it");
    return publishPost(post.id);
});

export const PATCH = route({ access: "user", body: postFields.partial() }, async ({ user, params, body }) => {
    const post = await ownPost(user, params.id);
    const platforms = body.platforms ?? post.platforms;
    if (body.scheduledFor && platforms.length === 0) throw new ApiError(400, "Choose where to post it");
    const updated = await prisma.post.updateMany({
        where: { id: post.id, status: { in: ["DRAFT", "SCHEDULED", "FAILED"] } },
        data: {
            ...body,
            ...(body.scheduledFor ? { status: "SCHEDULED" } : body.scheduledFor === null ? { status: "DRAFT" } : {}),
        },
    });
    if (updated.count === 0) throw new ApiError(409, "This post was already sent");
});

export const DELETE = route({ access: "user" }, async ({ user, params }) => {
    const post = await ownPost(user, params.id);
    await prisma.post.delete({ where: { id: post.id } });
});
