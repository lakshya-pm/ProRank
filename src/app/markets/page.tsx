import type { Metadata } from "next";
import Link from "next/link";
import prisma from "@/lib/prisma";
import { publicShop } from "@/lib/shops";
import { SiteFooter, SiteHeader } from "@/components/site";
import { Empty } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Markets", description: "Choose a market to find shops by what they sell." };

export default async function MarketsPage() {
    const markets = await prisma.market.findMany({
        where: { isActive: true },
        orderBy: [{ city: "asc" }, { name: "asc" }],
        include: { _count: { select: { shops: { where: publicShop() } } } },
    });
    return (
        <>
            <SiteHeader />
            <main className="mx-auto max-w-6xl px-4 py-10">
                <h1 className="text-3xl font-bold tracking-tight">Choose a market</h1>
                <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {markets.map((m) => (
                        <Link key={m.id} href={`/m/${m.slug}`} className="rounded-lg border border-line bg-paper p-5 hover:border-brand">
                            <h2 className="text-xl font-bold">{m.name}</h2>
                            {m.localName && <p lang="hi">{m.localName}</p>}
                            <p className="text-body">
                                {m.city}, {m._count.shops} shop{m._count.shops === 1 ? "" : "s"}
                            </p>
                        </Link>
                    ))}
                </div>
                {markets.length === 0 && <Empty title="No markets yet">The first market opens soon.</Empty>}
            </main>
            <SiteFooter />
        </>
    );
}
