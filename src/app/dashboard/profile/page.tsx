import type { Metadata } from "next";
import { Check, X } from "lucide-react";
import { auditListing } from "@/lib/audit";
import type { Hours } from "@/lib/categories";
import { requireShop } from "@/lib/dashboard";
import { configured } from "@/lib/env";
import { getProfile, googleToken } from "@/lib/google";
import prisma from "@/lib/prisma";
import { listingOf, rivalsOf } from "@/lib/scans";
import { formatDate } from "@/lib/utils";
import { Card, Empty, LinkButton, Note, PageTitle } from "@/components/ui";
import { ProfileForm } from "./form";

export const metadata: Metadata = { title: "Google profile" };

export default async function ProfilePage() {
    const { shop } = await requireShop();
    const listing = listingOf(shop);
    const [scan, location] = await Promise.all([
        prisma.rankScan.findFirst({ where: { shopId: shop.id }, orderBy: { createdAt: "desc" } }),
        shop.locationId ? prisma.location.findUnique({ where: { id: shop.locationId }, include: { platform: true } }) : null,
    ]);
    const token = location && (await googleToken(location.platform));
    const profile = token ? await getProfile(token, location.platform.extAccountId, location.externalId).catch(() => null) : null;
    const audit = listing && auditListing(listing, scan ? rivalsOf(scan) : []);

    return (
        <>
            <PageTitle title="Google profile">A complete profile helps Google match you to more searches, and helps people choose you.</PageTitle>
            <div className="space-y-5">
                {audit ? (
                    <Card>
                        <div className="flex items-baseline justify-between gap-3">
                            <h2 className="text-lg font-bold">Your listing today</h2>
                            <p>
                                <b className="text-2xl font-extrabold">{audit.score}</b>/100
                            </p>
                        </div>
                        <p className="text-body">
                            {listing.name}. Read from Google Maps{shop.listingAt && ` on ${formatDate(shop.listingAt)}`}. The score is ours, not Google&apos;s.
                        </p>
                        <ul className="mt-3 divide-y divide-line">
                            {audit.checks.map((c) => (
                                <li key={c.id} className="flex gap-3 py-3">
                                    {c.done ? (
                                        <Check className="mt-0.5 size-5 shrink-0 text-brand" aria-label="Done" />
                                    ) : (
                                        <X className="mt-0.5 size-5 shrink-0 text-bad" aria-label="Missing" />
                                    )}
                                    <span>
                                        <span className={c.done ? "text-body" : "font-semibold"}>{c.done ? c.has : c.title}</span>
                                        {!c.done && <span className="block text-body">{c.why}</span>}
                                    </span>
                                </li>
                            ))}
                        </ul>
                        {!profile && (
                            <p className="mt-3 text-body">
                                You can change all of these in{" "}
                                <a href="https://business.google.com" target="_blank" rel="noopener" className="text-brand underline">
                                    Google Business Profile
                                </a>
                                {configured.google() ? ", or here once Google is connected." : "."}
                            </p>
                        )}
                    </Card>
                ) : (
                    <Empty title="Find your business on Google Maps first">
                        <LinkButton href="/dashboard/connections" className="mt-3">
                            Find my business
                        </LinkButton>
                    </Empty>
                )}

                {profile ? (
                    <>
                        {profile.pendingEdits && <Note tone="warn">Google is still checking your last change.</Note>}
                        <ProfileForm
                            key={shop.id}
                            shopId={shop.id}
                            ai={configured.ai()}
                            profile={{ description: profile.description, phone: profile.phone, website: profile.website, hours: profile.hours as Hours }}
                        />
                    </>
                ) : location ? (
                    <Note tone="warn">Google did not send your profile just now. Reload the page, or connect Google again on the Connections page.</Note>
                ) : (
                    audit &&
                    configured.google() && (
                        <Card>
                            <h2 className="text-lg font-bold">Edit it from here</h2>
                            <p className="mt-1 text-body">Connect Google to change your description, hours, phone and website without leaving ProRank.</p>
                            <LinkButton href="/dashboard/connections" look="plain" className="mt-3">
                                Connect Google
                            </LinkButton>
                        </Card>
                    )
                )}
            </div>
        </>
    );
}
