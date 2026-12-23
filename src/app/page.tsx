import Link from "next/link";
import { ArrowRight, MessageCircle, QrCode, Search, Sparkles } from "lucide-react";
import prisma from "@/lib/prisma";
import { publicShop } from "@/lib/shops";
import { SiteFooter, SiteHeader } from "@/components/site";
import { Signboard } from "@/components/signboard";
import { Card, LinkButton } from "@/components/ui";

export const dynamic = "force-dynamic";

const offers = [
    {
        icon: Search,
        title: "Found by what you sell",
        text: "Buyers search the market for “almonds” or “school bags” and see the shops that have them.",
    },
    {
        icon: MessageCircle,
        title: "Enquiries on your WhatsApp",
        text: "Your page opens a WhatsApp chat with you. No app to learn and no commission on what you sell.",
    },
    {
        icon: QrCode,
        title: "A Google review poster",
        text: "Print it and keep it at the counter. One scan opens your Google review page.",
    },
    {
        icon: Sparkles,
        title: "Posts and replies written for you",
        text: "Every week ProRank writes a post and review replies in your language. You check them and tap send.",
    },
];

export default async function HomePage() {
    const markets = await prisma.market.findMany({
        where: { isActive: true },
        orderBy: { createdAt: "asc" },
        take: 6,
        include: { _count: { select: { shops: { where: publicShop() } } } },
    });

    return (
        <>
            <SiteHeader />
            <main>
                <section className="border-b border-line bg-paper">
                    <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 md:grid-cols-[1.15fr_1fr] md:py-20">
                        <div>
                            <h1 className="text-4xl font-bold leading-[1.1] tracking-tight text-balance sm:text-5xl">
                                Your shop, known across the whole market
                            </h1>
                            <p lang="hi" className="mt-3 text-xl text-brand">
                                आपकी दुकान, पूरे बाज़ार में मशहूर
                            </p>
                            <p className="mt-4 max-w-xl text-lg text-body">
                                ProRank gives every shop in the market its own page, WhatsApp enquiries and more Google reviews. It takes
                                about five minutes, on your phone.
                            </p>
                            <div className="mt-7 flex flex-wrap gap-3">
                                <LinkButton href="/login" className="px-6 text-lg">
                                    Add your shop free
                                </LinkButton>
                                <LinkButton href="/markets" look="plain" className="px-6 text-lg">
                                    Find a shop
                                </LinkButton>
                            </div>
                        </div>
                        <figure className="mx-auto w-full max-w-sm rounded-lg border border-line bg-ground p-3" aria-label="Example of a shop page">
                            <Signboard name="Your Shop Name" localName="आपकी दुकान" line="Shop 42, Lane 3" color="red" as="p" />
                            <div className="space-y-2 px-1 pt-4">
                                {[
                                    ["Almonds", "₹900 / kg"],
                                    ["Cashews", "₹1,050 / kg"],
                                    ["Gift box", "Ask for price"],
                                ].map(([name, price]) => (
                                    <div key={name} className="flex justify-between border-b border-line pb-2">
                                        <span className="font-medium">{name}</span>
                                        <span className="text-body">{price}</span>
                                    </div>
                                ))}
                                <div className="flex items-center justify-center gap-2 rounded-md bg-brand py-2.5 font-medium text-white">
                                    <MessageCircle className="size-5" aria-hidden /> Ask on WhatsApp
                                </div>
                            </div>
                            <figcaption className="pt-3 text-center text-[15px] text-quiet">This is how your page looks</figcaption>
                        </figure>
                    </div>
                </section>

                <section className="mx-auto max-w-6xl px-4 pt-14">
                    <h2 className="text-3xl font-bold tracking-tight">What your shop gets</h2>
                    <div className="mt-6 grid gap-4 sm:grid-cols-2">
                        {offers.map(({ icon: Icon, title, text }) => (
                            <Card key={title} className="flex gap-4">
                                <Icon className="mt-1 size-6 shrink-0 text-brand" aria-hidden />
                                <div>
                                    <h3 className="text-xl font-bold">{title}</h3>
                                    <p className="mt-1 text-body">{text}</p>
                                </div>
                            </Card>
                        ))}
                    </div>
                    <p className="mt-5 max-w-2xl text-body">
                        We do not promise you the first place on Google. Nobody honestly can. We do the work that helps, and show you how many
                        people saw your shop and contacted you.
                    </p>
                </section>

                {markets.length > 0 && (
                    <section className="mx-auto max-w-6xl px-4 pt-14">
                        <h2 className="text-3xl font-bold tracking-tight">Markets on ProRank</h2>
                        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {markets.map((m) => (
                                <Link key={m.id} href={`/m/${m.slug}`} className="group rounded-lg border border-line bg-paper p-5 hover:border-brand">
                                    <h3 className="flex items-center justify-between text-xl font-bold">
                                        {m.name} <ArrowRight className="size-5 text-brand" aria-hidden />
                                    </h3>
                                    <p className="text-body">
                                        {m.city}
                                        {m._count.shops > 0 ? `, ${m._count.shops} shop${m._count.shops === 1 ? "" : "s"}` : ", now adding the first shops"}
                                    </p>
                                </Link>
                            ))}
                        </div>
                    </section>
                )}
            </main>
            <SiteFooter />
        </>
    );
}
