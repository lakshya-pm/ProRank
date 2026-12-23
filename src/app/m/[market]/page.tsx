import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import Link from "next/link";
import { cache } from "react";
import { Search } from "lucide-react";
import prisma from "@/lib/prisma";
import { publicShop, recordSearch, searchShops } from "@/lib/shops";
import { rateLimit } from "@/lib/rate-limit";
import { SiteFooter, SiteHeader } from "@/components/site";
import { ShopCard } from "@/components/shop-card";
import { Button, Empty, inputClass, LinkButton } from "@/components/ui";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

interface Props {
    params: Promise<{ market: string }>;
    searchParams: Promise<{ q?: string; category?: string; sells?: string }>;
}

const getMarket = cache((slug: string) => prisma.market.findFirst({ where: { slug, isActive: true } }));
const one = (value: unknown) => (typeof value === "string" ? value : "");

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
    const market = await getMarket((await params).market);
    if (!market) return {};
    const filtered = Object.keys(await searchParams).length > 0;
    return {
        title: `Shops in ${market.name}, ${market.city}`,
        description: `Find shops in ${market.name}, ${market.city} by what they sell. See prices and message the shop on WhatsApp.`,
        alternates: { canonical: `/m/${market.slug}` },
        ...(filtered ? { robots: { index: false } } : {}),
    };
}

/** Counts what buyers look for. Bots and repeat reloads are left out. */
async function noteSearch(marketId: string, q: string, results: number) {
    const h = await headers();
    if (/bot|crawl|spider|headless/i.test(h.get("user-agent") || "") || h.get("next-router-prefetch")) return;
    try {
        await rateLimit(`search:${h.get("x-forwarded-for")?.split(",")[0] || "unknown"}:${q.toLowerCase().slice(0, 40)}`, 1, 3600);
        await recordSearch(marketId, q, results);
    } catch {}
}

export default async function MarketPage({ params, searchParams }: Props) {
    const market = await getMarket((await params).market);
    if (!market) notFound();
    const search = await searchParams;
    const q = one(search.q).trim();
    const category = one(search.category);
    const sells = one(search.sells);

    const [shops, categories] = await Promise.all([
        searchShops(market.id, { q, category, sells }),
        prisma.shop.groupBy({ by: ["category"], where: { ...publicShop(), marketId: market.id }, _count: true, orderBy: { category: "asc" } }),
    ]);
    if (q) await noteSearch(market.id, q, shops.length);

    const link = (change: Record<string, string>) => {
        const next = new URLSearchParams(Object.entries({ q, category, sells, ...change }).filter(([, v]) => v));
        return `/m/${market.slug}${next.size ? `?${next}` : ""}`;
    };
    const chip = (active: boolean) =>
        cn("rounded-full border px-4 py-1.5", active ? "border-brand bg-brand text-white" : "border-line bg-paper hover:border-brand");

    return (
        <>
            <SiteHeader />
            <main>
                <div className="border-b border-line bg-paper">
                    <div className="mx-auto max-w-6xl px-4 py-8">
                        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{market.name}</h1>
                        <p className="text-body">
                            {market.localName && <span lang="hi">{market.localName}, </span>}
                            {market.city}
                        </p>
                        {market.description && <p className="mt-2 max-w-3xl text-body">{market.description}</p>}
                        <form action={`/m/${market.slug}`} className="mt-5 flex max-w-2xl gap-2" role="search">
                            <input
                                name="q"
                                type="search"
                                defaultValue={q}
                                maxLength={80}
                                placeholder="What are you looking for?"
                                aria-label={`Search ${market.name}`}
                                className={cn(inputClass, "min-h-12 text-lg")}
                            />
                            {category && <input type="hidden" name="category" value={category} />}
                            {sells && <input type="hidden" name="sells" value={sells} />}
                            <Button type="submit" className="min-h-12 px-5">
                                <Search className="size-5" aria-hidden /> <span className="max-sm:sr-only">Search</span>
                            </Button>
                        </form>
                    </div>
                </div>

                <div className="mx-auto max-w-6xl px-4 py-6">
                    {categories.length > 0 && (
                        <nav aria-label="What shops sell" className="mb-6 flex flex-wrap gap-2 text-[15px]">
                            <Link href={link({ category: "" })} className={chip(!category)}>
                                All shops
                            </Link>
                            {categories.map((c) => (
                                <Link key={c.category} href={link({ category: c.category })} className={chip(category === c.category)}>
                                    {c.category}
                                </Link>
                            ))}
                            <Link href={link({ sells: sells ? "" : "wholesale" })} className={chip(sells === "wholesale")}>
                                Wholesale only
                            </Link>
                        </nav>
                    )}
                    {(q || category || sells) && (
                        <p className="mb-4 text-body" role="status">
                            {shops.length} shop{shops.length === 1 ? "" : "s"}
                            {q && <> for “{q}”</>}
                        </p>
                    )}
                    {shops.length > 0 ? (
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {shops.map((shop) => (
                                <ShopCard key={shop.id} shop={shop} marketSlug={market.slug} />
                            ))}
                        </div>
                    ) : q || category || sells ? (
                        <Empty title="No shop has listed that yet">Try a simpler word, or look through all the shops.</Empty>
                    ) : (
                        <Empty title={`Be the first shop in ${market.name}`}>
                            <p>We are adding shops now. Listing is free.</p>
                            <LinkButton href="/login" className="mt-4">
                                Add your shop
                            </LinkButton>
                        </Empty>
                    )}
                </div>
            </main>
            <SiteFooter />
        </>
    );
}
