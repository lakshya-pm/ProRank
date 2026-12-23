import type { MetadataRoute } from "next";
import prisma from "@/lib/prisma";
import { appUrl } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const [markets, shops] = await Promise.all([
        prisma.market.findMany({ where: { isActive: true }, select: { slug: true } }),
        prisma.shop.findMany({
            where: { status: "LIVE", isExample: false, market: { isActive: true } },
            select: { slug: true, updatedAt: true, market: { select: { slug: true } } },
            take: 45_000,
        }),
    ]);
    return [
        ...["", "/markets", "/pricing", "/partners", "/privacy", "/terms"].map((path) => ({ url: `${appUrl()}${path}` })),
        ...markets.map((m) => ({ url: `${appUrl()}/m/${m.slug}`, changeFrequency: "daily" as const })),
        ...shops.map((s) => ({ url: `${appUrl()}/m/${s.market.slug}/${s.slug}`, lastModified: s.updatedAt })),
    ];
}
