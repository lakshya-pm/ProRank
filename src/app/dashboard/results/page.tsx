import type { Metadata } from "next";
import { requireShop } from "@/lib/dashboard";
import { configured } from "@/lib/env";
import { getPerformance, getSearchTerms, googleToken } from "@/lib/google";
import prisma from "@/lib/prisma";
import { eventTotals } from "@/lib/shops";
import { Card, Empty, LinkButton, Note, PageTitle } from "@/components/ui";

export const metadata: Metadata = { title: "Results" };

const LABELS = { views: "Saw your profile", calls: "Tapped Call", directions: "Asked for directions", website: "Opened your website" } as const;

export default async function ResultsPage() {
    const { shop } = await requireShop();
    const [qr, location] = await Promise.all([
        eventTotals(shop.id, 28),
        shop.locationId ? prisma.location.findUnique({ where: { id: shop.locationId }, include: { platform: true } }) : null,
    ]);
    const token = location && (await googleToken(location.platform));
    const [performance, found] = token
        ? await Promise.all([getPerformance(token, location.externalId).catch(() => null), getSearchTerms(token, location.externalId).catch(() => null)])
        : [null, null];
    const most = Math.max(1, ...(performance?.daily.map((d) => d.views) || []));

    return (
        <>
            <PageTitle title="Results">What customers did in the last 28 days, compared with the 28 days before.</PageTitle>
            <div className="space-y-5">
                {performance ? (
                    <Card>
                        <h2 className="text-lg font-bold">On Google</h2>
                        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-4">
                            {(Object.keys(LABELS) as (keyof typeof LABELS)[]).map((k) => (
                                <Number key={k} label={LABELS[k]} now={performance.now[k]} before={performance.before[k]} />
                            ))}
                        </dl>
                        <h3 className="mt-6 font-semibold">Profile views each day</h3>
                        <div className="mt-2 flex h-28 items-end gap-1" role="img" aria-label={`Between ${Math.min(...performance.daily.map((d) => d.views))} and ${most} views a day`}>
                            {performance.daily.map((d) => (
                                <span
                                    key={d.day}
                                    title={`${day(d.day)}: ${d.views}`}
                                    className="flex-1 rounded-t-sm bg-brand"
                                    style={{ height: `${Math.max(2, (100 * d.views) / most)}%` }}
                                />
                            ))}
                        </div>
                        <p className="mt-1 flex justify-between text-sm text-quiet">
                            <span>{day(performance.daily[0].day)}</span>
                            <span>{day(performance.daily[27].day)}</span>
                        </p>
                        <p className="mt-3 text-sm text-quiet">Counted by Google. Its numbers arrive about three days late.</p>
                    </Card>
                ) : location ? (
                    <Note tone="warn">Google did not send your numbers just now. Reload the page, or connect Google again on the Connections page.</Note>
                ) : (
                    <Empty title="Connect Google to see calls, directions and views">
                        <p>
                            {configured.google()
                                ? "Google counts these for every business profile. We show them as they are."
                                : "ProRank is waiting for Google's approval to read these. Until then you can see them in your Google Business Profile, under Performance."}
                        </p>
                        {configured.google() && (
                            <LinkButton href="/dashboard/connections" className="mt-4">
                                Connect Google
                            </LinkButton>
                        )}
                    </Empty>
                )}

                {found && found.terms.length > 0 && (
                    <Card>
                        <h2 className="text-lg font-bold">What people typed before they saw you</h2>
                        <p className="text-body">{found.month}</p>
                        <ul className="mt-2 divide-y divide-line">
                            {found.terms.map((t) => (
                                <li key={t.term} className="flex justify-between gap-4 py-2">
                                    <span className="break-words">{t.term}</span>
                                    <span className="shrink-0 tabular-nums text-body">{t.fewerThan ? `fewer than ${t.count}` : t.count.toLocaleString("en-IN")}</span>
                                </li>
                            ))}
                        </ul>
                    </Card>
                )}

                <Card>
                    <h2 className="text-lg font-bold">Your review QR</h2>
                    <dl className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-4">
                        <Number label="Scanned it" now={qr.current.QR_SCAN} before={qr.previous.QR_SCAN} />
                        <Number label="Went on to Google" now={qr.current.REVIEW_TAP} before={qr.previous.REVIEW_TAP} />
                    </dl>
                    <p className="mt-3 text-sm text-quiet">Your own scans are not counted while you are signed in.</p>
                </Card>
            </div>
        </>
    );
}

const day = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });

function Number({ label, now, before }: { label: string; now: number; before: number }) {
    return (
        <div className="flex flex-col-reverse justify-end">
            <dt className="leading-snug text-body">
                {label}
                <span className="block text-sm text-quiet">{before.toLocaleString("en-IN")} before</span>
            </dt>
            <dd className="text-3xl font-extrabold tracking-tight tabular-nums">{now.toLocaleString("en-IN")}</dd>
        </div>
    );
}
