import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { BadgeCheck, MapPin, MessageCircle, Phone, Star } from "lucide-react";
import prisma from "@/lib/prisma";
import { currentUser, isAdmin } from "@/lib/auth";
import { appUrl } from "@/lib/env";
import { DAYS, clock, openNow, type Hours } from "@/lib/categories";
import { directionsLink, reviewLink } from "@/lib/shops";
import { absoluteUrl } from "@/lib/storage";
import { paise } from "@/lib/utils";
import { chatLink } from "@/lib/whatsapp";
import { SiteFooter, SiteHeader } from "@/components/site";
import { Signboard } from "@/components/signboard";
import { MessageForm } from "@/components/message-form";
import { TrackLink, TrackView } from "@/components/track";
import { Card, Note } from "@/components/ui";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ market: string; shop: string }> };

const getShop = cache((market: string, slug: string) =>
    prisma.shop.findFirst({
        where: { slug, market: { slug: market } },
        include: { market: true, products: { orderBy: [{ inStock: "desc" }, { sort: "asc" }] } },
    }),
);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { market, shop: slug } = await params;
    const shop = await getShop(market, slug);
    if (!shop || shop.status !== "LIVE") return { robots: { index: false } };
    const title = `${shop.name}, ${shop.market.name}`;
    const description =
        shop.description || `${shop.category} in ${shop.market.name}, ${shop.market.city}. See products and message the shop on WhatsApp.`;
    return {
        title,
        description: description.slice(0, 160),
        alternates: { canonical: `/m/${market}/${slug}` },
        openGraph: { title, description, ...(shop.photoUrl ? { images: [absoluteUrl(shop.photoUrl)] } : {}) },
        ...(shop.isExample ? { robots: { index: false } } : {}),
    };
}

export default async function ShopPage({ params }: Props) {
    const { market, shop: slug } = await params;
    const shop = await getShop(market, slug);
    if (!shop) notFound();

    // Before a shop is live, only the people who manage it can look at the page.
    const live = shop.status === "LIVE" && shop.market.isActive;
    if (!live) {
        const user = await currentUser();
        if (!user || !(user.id === shop.ownerId || user.id === shop.addedById || isAdmin(user))) notFound();
    }

    const hours = (shop.hours || {}) as Hours;
    const now = openNow(hours);
    const where = [shop.shopNumber && `Shop ${shop.shopNumber}`, shop.lane, shop.landmark && `near ${shop.landmark}`, shop.market.name, shop.market.city]
        .filter(Boolean)
        .join(", ");
    const review = reviewLink(shop);
    const hello = `Hello ${shop.name}, I found your shop on ProRank.`;

    const structured = {
        "@context": "https://schema.org",
        "@type": "Store",
        name: shop.name,
        url: `${appUrl()}/m/${market}/${slug}`,
        ...(shop.description ? { description: shop.description } : {}),
        ...(shop.photoUrl ? { image: absoluteUrl(shop.photoUrl) } : {}),
        ...(shop.phone || shop.whatsapp ? { telephone: `+91${shop.phone || shop.whatsapp}` } : {}),
        address: {
            "@type": "PostalAddress",
            streetAddress: [shop.shopNumber && `Shop ${shop.shopNumber}`, shop.lane, shop.market.name].filter(Boolean).join(", "),
            addressLocality: shop.market.city,
            addressRegion: shop.market.state,
            addressCountry: "IN",
        },
        openingHoursSpecification: DAYS.flatMap(([key, name]) => {
            const day = hours[key];
            return day ? [{ "@type": "OpeningHoursSpecification", dayOfWeek: name, opens: day[0], closes: day[1] }] : [];
        }),
    };

    const contact = "inline-flex min-h-12 items-center justify-center gap-2 rounded-md px-4 py-2 font-medium";
    return (
        <>
            <SiteHeader />
            {live && <TrackView shop={shop.id} type="PAGE_VIEW" />}
            {live && !shop.isExample && (
                // "<" is escaped so shop text can never close the script tag.
                <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structured).replace(/</g, "\\u003c") }} />
            )}
            <main className="mx-auto max-w-5xl px-4 py-6">
                <Link href={`/m/${shop.market.slug}`} className="text-brand hover:underline">
                    ← All shops in {shop.market.name}
                </Link>
                {!live && (
                    <Note tone="warn" className="mt-3">
                        Only you can see this page until the shop goes live.
                    </Note>
                )}
                {shop.isExample && (
                    <Note tone="warn" className="mt-3">
                        This is an example page. The shop, its products and prices are made up.
                    </Note>
                )}
                <div className="mt-4">
                    <Signboard name={shop.name} localName={shop.localName} line={shop.category} color={shop.signColor} size="page" as="h1" />
                </div>

                <div className="mt-5 grid gap-6 md:grid-cols-[1fr_20rem]">
                    <div className="order-2 space-y-8 md:order-1">
                        {shop.description && <p className="whitespace-pre-line text-lg">{shop.description}</p>}
                        <section>
                            <h2 className="text-2xl font-bold">Products</h2>
                            {shop.products.length === 0 ? (
                                <p className="mt-2 text-body">No products listed yet. Message the shop to ask what they have.</p>
                            ) : (
                                <ul className="mt-3 grid gap-x-6 sm:grid-cols-2">
                                    {shop.products.map((p) => (
                                        <li key={p.id} className="flex items-center gap-3 border-b border-line py-3">
                                            {p.photoUrl && (
                                                <Image src={p.photoUrl} alt="" width={64} height={64} unoptimized className="size-16 shrink-0 rounded object-cover" />
                                            )}
                                            <div className="min-w-0 flex-1">
                                                <p className="font-medium leading-snug">{p.name}</p>
                                                {p.localName && <p className="text-body">{p.localName}</p>}
                                                <p className="text-body">
                                                    {!p.inStock ? "Out of stock" : p.price ? `${paise(p.price)}${p.unit ? ` / ${p.unit}` : ""}` : "Ask for price"}
                                                </p>
                                            </div>
                                            {shop.whatsapp && !shop.isExample && (
                                                <TrackLink
                                                    shop={shop.id}
                                                    type="WHATSAPP_TAP"
                                                    href={chatLink(shop.whatsapp, `${hello} Do you have ${p.name}?`)}
                                                    target="_blank"
                                                    rel="noopener"
                                                    aria-label={`Ask about ${p.name} on WhatsApp`}
                                                    className="grid size-11 shrink-0 place-items-center rounded-full text-brand hover:bg-brand-soft"
                                                >
                                                    <MessageCircle className="size-6" aria-hidden />
                                                </TrackLink>
                                            )}
                                        </li>
                                    ))}
                                </ul>
                            )}
                            {shop.products.some((p) => p.price) && (
                                <p className="mt-3 text-[15px] text-quiet">Prices are set by the shop and can change. Please confirm before you visit.</p>
                            )}
                        </section>
                        {live && !shop.isExample && (
                            <section>
                                <h2 className="text-2xl font-bold">Need a larger quantity?</h2>
                                <p className="mb-4 text-body">Tell the shop what you need and they will call you back.</p>
                                <MessageForm shop={shop.id} kind="ENQUIRY" />
                            </section>
                        )}
                    </div>

                    <aside className="order-1 space-y-4 md:order-2">
                        <Card className="space-y-3">
                            {shop.isExample ? (
                                <span className={`${contact} w-full bg-brand/60 text-white`}>
                                    <MessageCircle className="size-5" aria-hidden /> Ask on WhatsApp
                                </span>
                            ) : (
                                <>
                                    {shop.whatsapp && (
                                        <TrackLink shop={shop.id} type="WHATSAPP_TAP" href={chatLink(shop.whatsapp, hello)} target="_blank" rel="noopener" className={`${contact} w-full bg-brand text-white hover:bg-brand-dark`}>
                                            <MessageCircle className="size-5" aria-hidden /> Ask on WhatsApp
                                        </TrackLink>
                                    )}
                                    <div className="grid grid-cols-2 gap-3">
                                        {(shop.phone || shop.whatsapp) && (
                                            <TrackLink shop={shop.id} type="CALL_TAP" href={`tel:+91${shop.phone || shop.whatsapp}`} className={`${contact} border border-line hover:bg-ground`}>
                                                <Phone className="size-5" aria-hidden /> Call
                                            </TrackLink>
                                        )}
                                        <TrackLink shop={shop.id} type="DIRECTIONS_TAP" href={directionsLink(shop)} target="_blank" rel="noopener" className={`${contact} border border-line hover:bg-ground`}>
                                            <MapPin className="size-5" aria-hidden /> Directions
                                        </TrackLink>
                                    </div>
                                </>
                            )}
                            <p>{where}</p>
                            {now && <p className={now.open ? "font-medium text-brand" : "font-medium text-warn"}>{now.label}</p>}
                            {Object.keys(hours).length > 0 && (
                                <details>
                                    <summary className="text-brand">All opening hours</summary>
                                    <table className="mt-2 w-full text-[15px]">
                                        <tbody>
                                            {DAYS.map(([key, name]) => (
                                                <tr key={key}>
                                                    <th className="py-0.5 text-left font-normal">{name}</th>
                                                    <td className="text-right">{hours[key] ? `${clock(hours[key]![0])} to ${clock(hours[key]![1])}` : "Closed"}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </details>
                            )}
                            <p className="text-body">
                                {{ RETAIL: "Retail", WHOLESALE: "Wholesale only", BOTH: "Retail and wholesale" }[shop.sellsAs]}
                                {shop.minOrder && `. Minimum order: ${shop.minOrder}`}
                            </p>
                            {shop.languages.length > 0 && <p className="text-body">Speaks {shop.languages.join(", ")}</p>}
                            {shop.visitedAt && (
                                <p className="flex items-start gap-1.5 text-body">
                                    <BadgeCheck className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden /> ProRank visited this shop and checked its details
                                </p>
                            )}
                        </Card>
                        {review && !shop.isExample && (
                            <TrackLink shop={shop.id} type="REVIEW_TAP" href={review} target="_blank" rel="noopener" className={`${contact} w-full border border-line bg-paper hover:bg-ground`}>
                                <Star className="size-5" aria-hidden /> Review on Google
                            </TrackLink>
                        )}
                        {shop.photoUrl && (
                            <Image src={shop.photoUrl} alt={`${shop.name} shop front`} width={640} height={480} unoptimized className="w-full rounded-lg object-cover" />
                        )}
                    </aside>
                </div>
            </main>
            <SiteFooter />
        </>
    );
}
