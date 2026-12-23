import type { Metadata } from "next";
import prisma from "@/lib/prisma";
import { requireShop } from "@/lib/dashboard";
import { configured } from "@/lib/env";
import { connectedPlatforms } from "@/lib/growth";
import { appUrl } from "@/lib/env";
import { PageTitle } from "@/components/ui";
import { Posts } from "./posts";

export const metadata: Metadata = { title: "Posts" };

export default async function PostsPage() {
    const { shop } = await requireShop();
    const [posts, connected] = await Promise.all([
        prisma.post.findMany({ where: { shopId: shop.id }, orderBy: { createdAt: "desc" }, take: 50 }),
        connectedPlatforms(shop),
    ]);
    return (
        <>
            <PageTitle title="Posts">Share them on WhatsApp, or publish to the accounts you connected.</PageTitle>
            <Posts
                key={shop.id}
                shopId={shop.id}
                connected={connected}
                language={shop.postLanguage}
                pageUrl={`${appUrl()}/m/${shop.market.slug}/${shop.slug}`}
                ai={configured.ai()}
                images={configured.images()}
                posts={posts.map((p) => ({
                    id: p.id,
                    caption: p.caption,
                    hashtags: p.hashtags,
                    imageUrl: p.imageUrl,
                    platforms: p.platforms,
                    status: p.status,
                    error: p.error,
                    date: (p.postedAt || p.scheduledFor || p.createdAt).toISOString(),
                    auto: p.mode === "AUTO",
                }))}
            />
        </>
    );
}
