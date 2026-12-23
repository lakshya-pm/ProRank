import type { Metadata } from "next";
import { Check } from "lucide-react";
import prisma from "@/lib/prisma";
import { requireShop } from "@/lib/dashboard";
import { configured } from "@/lib/env";
import { reviewLink } from "@/lib/shops";
import { Action } from "@/components/action";
import { Card, Note, PageTitle } from "@/components/ui";
import { FindOnGoogle, PasteLink } from "./link";

export const metadata: Metadata = { title: "Connections" };

const RESULTS: Record<string, { tone: "info" | "warn" | "bad"; text: string }> = {
    connected: { tone: "info", text: "Connected." },
    expired: { tone: "warn", text: "That took too long. Please connect again." },
    cancelled: { tone: "warn", text: "Nothing was connected, because permission was not given." },
    failed: { tone: "bad", text: "The connection did not work. Please try again." },
    "no-access": { tone: "warn", text: "Google has not opened this access for ProRank yet. Rank checks and your QR work without it." },
    "no-listing": { tone: "warn", text: "This Google account has no business listing. Sign in with the account that manages your business on Google." },
    "no-page": { tone: "warn", text: "This Facebook account has no page. Create a page for your business first, then connect again." },
};
const NAMES = { GOOGLE: "Google Business Profile", FACEBOOK: "Facebook page", INSTAGRAM: "Instagram" } as const;

export default async function ConnectionsPage({ searchParams }: { searchParams: Promise<{ result?: string }> }) {
    const { user, shop } = await requireShop();
    const result = RESULTS[(await searchParams).result || ""];
    const own = shop.ownerId === user.id;
    const platforms = await prisma.platform.findMany({
        where: { userId: shop.ownerId },
        select: { id: true, type: true, accountName: true, locations: { select: { id: true, name: true, address: true } } },
        orderBy: { connectedAt: "asc" },
    });
    const link = reviewLink(shop);
    const locations = platforms.flatMap((p) => (p.type === "GOOGLE" ? p.locations : []));

    return (
        <>
            <PageTitle title="Connections" />
            <div className="space-y-5">
                {result && <Note tone={result.tone}>{result.text}</Note>}
                <Card>
                    <h2 className="text-lg font-bold">Your Google listing</h2>
                    <p className="mt-1 text-body">Rank checks, the audit and your review QR need this. No Google password.</p>
                    {link && (
                        <p className="mt-3 flex flex-wrap items-center gap-2">
                            <Check className="size-5 text-brand" aria-hidden /> Linked.
                            <a href={link} target="_blank" rel="noopener" className="text-brand underline">
                                Check that it opens your review page
                            </a>
                        </p>
                    )}
                    {!configured.ranks() && <p className="mt-3 text-quiet">Finding it for you is not switched on yet. Paste your review link for now.</p>}
                    {configured.ranks() && <FindOnGoogle shopId={shop.id} name={shop.name} />}
                    <PasteLink shopId={shop.id} />
                </Card>

                <Card>
                    <h2 className="text-lg font-bold">Connected accounts</h2>
                    <p className="mt-1 text-body">Google lets us show and answer your reviews, edit your profile, publish posts and show your calls and views. Facebook and Instagram are for posts.</p>
                    {platforms.length > 0 && (
                        <ul className="mt-3 divide-y divide-line border-y border-line">
                            {platforms.map((p) => (
                                <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                                    <span>
                                        <b className="block">{NAMES[p.type]}</b>
                                        <span className="text-body">{p.accountName}</span>
                                    </span>
                                    {own && (
                                        <Action path={`/api/platforms/${p.id}`} method="DELETE" look="danger" confirm="Disconnect it?">
                                            Disconnect
                                        </Action>
                                    )}
                                </li>
                            ))}
                        </ul>
                    )}
                    {locations.length > 0 && (
                        <div className="mt-4">
                            <h3 className="font-semibold">Which listing is {shop.name}?</h3>
                            <ul className="mt-1 divide-y divide-line">
                                {locations.map((l) => (
                                    <li key={l.id} className="flex flex-wrap items-center justify-between gap-3 py-2">
                                        <span>
                                            {l.name} <span className="block text-body">{l.address}</span>
                                        </span>
                                        {l.id === shop.locationId ? (
                                            <span className="font-semibold text-brand">This one</span>
                                        ) : (
                                            <Action path={`/api/shops/${shop.id}/google`} body={{ locationId: l.id }} look="plain">
                                                Choose
                                            </Action>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                    {!own ? (
                        <p className="mt-3 text-body">Only the owner can connect accounts, from their own sign-in.</p>
                    ) : (
                        <div className="mt-4 flex flex-wrap items-center gap-3">
                            {/* Plain links: these leave the app for Google or Facebook. */}
                            {configured.google() && <Connect href="/api/auth/google">Connect Google</Connect>}
                            {configured.meta() && <Connect href="/api/auth/facebook">Connect Facebook and Instagram</Connect>}
                            {!configured.google() && <p className="text-quiet">Google: waiting for Google to approve ProRank&apos;s access.</p>}
                            {!configured.meta() && <p className="text-quiet">Facebook and Instagram: not switched on yet.</p>}
                        </div>
                    )}
                </Card>
            </div>
        </>
    );
}

function Connect({ href, children }: { href: string; children: string }) {
    return (
        <a href={href} className="inline-flex min-h-11 items-center rounded-md border border-line bg-paper px-4 font-semibold hover:bg-ground">
            {children}
        </a>
    );
}
