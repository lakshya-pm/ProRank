import type { Metadata } from "next";
import Link from "next/link";
import { activePlan } from "@/lib/billing";
import { requireShop } from "@/lib/dashboard";
import { configured } from "@/lib/env";
import { COIN_COSTS, PLANS } from "@/lib/plans";
import prisma from "@/lib/prisma";
import { change, reviewGap } from "@/lib/ranking";
import { cellsOf, latestScans, rivalsOf } from "@/lib/scans";
import { cn, formatDate } from "@/lib/utils";
import { Action } from "@/components/action";
import { RankLegend, RankMap } from "@/components/rank-map";
import { Card, Empty, LinkButton, Note, PageTitle } from "@/components/ui";
import { AddTerm, Reach } from "./forms";

export const metadata: Metadata = { title: "Ranking" };

export default async function RankingPage({ searchParams }: { searchParams: Promise<{ q?: string; check?: string }> }) {
    const { shop } = await requireShop();
    const [terms, scans, plan, params] = await Promise.all([
        prisma.searchTerm.findMany({ where: { shopId: shop.id }, orderBy: { createdAt: "asc" } }),
        latestScans(shop.id),
        activePlan(shop.ownerId),
        searchParams,
    ]);
    const limit = PLANS[plan.id].terms;
    const term = terms.find((t) => t.text === params.q)?.text || terms[0]?.text;
    const history = (term && scans.get(term)) || [];
    const shown = Math.max(0, history.findIndex((s) => s.id === params.check));
    const [now, before] = [history[shown], history[shown + 1]];
    const moved = now && change(now, before);
    const rivals = now ? rivalsOf(now) : [];
    const gap = now && reviewGap(now.reviews ?? 0, rivals);
    const linked = !!shop.googlePlaceId && shop.lat !== null;

    if (!linked) {
        return (
            <>
                <PageTitle title="Ranking" />
                <Empty title="Find your business on Google Maps first">
                    <p>Then we know which business to look for, and where to measure from.</p>
                    <LinkButton href="/dashboard/connections" className="mt-4">
                        Find my business
                    </LinkButton>
                </Empty>
            </>
        );
    }

    return (
        <>
            <PageTitle title="Ranking">Your position on Google Maps when someone searches from 25 places around you.</PageTitle>
            <div className="space-y-5">
                {!configured.ranks() && <Note tone="warn">Rank checks are not switched on yet. They need ProRank&apos;s account at the lookup service.</Note>}
                {terms.length > 0 && (
                    <nav aria-label="Searches you track" className="flex flex-wrap gap-2">
                        {terms.map((t) => (
                            <Link
                                key={t.id}
                                href={`/dashboard/ranking?q=${encodeURIComponent(t.text)}`}
                                aria-current={t.text === term ? "page" : undefined}
                                className={cn("rounded-full border px-4 py-2 font-semibold", t.text === term ? "border-brand bg-brand text-white" : "border-line bg-paper hover:border-brand")}
                            >
                                {t.text}
                            </Link>
                        ))}
                    </nav>
                )}

                {term && (
                    <Card>
                        {now ? (
                            <div className="grid gap-6 md:grid-cols-[1.2fr_1fr]">
                                <div className="space-y-3">
                                    <RankMap cells={cellsOf(now)} radius={now.radius} />
                                    <RankLegend />
                                </div>
                                <div>
                                    <h2 className="text-lg font-bold">“{term}”</h2>
                                    <p className="text-quiet">Checked {formatDate(now.createdAt)}</p>
                                    <dl className="mt-4 grid grid-cols-2 gap-4">
                                        <Stat label="In the top 3" value={`${now.top3} of ${cellsOf(now).length}`} />
                                        <Stat label="Average position" value={String(now.average)} />
                                    </dl>
                                    {moved && (
                                        <p className={cn("mt-4 font-semibold", moved.better === null ? "text-body" : moved.better ? "text-brand" : "text-bad")}>{moved.text}.</p>
                                    )}
                                    {gap && gap.missing > 0 && (
                                        <p className="mt-3 text-body">
                                            The three businesses that show up most have about {gap.typical} reviews. You have {now.reviews ?? 0}.{" "}
                                            <Link href="/dashboard/poster" className="text-brand underline">
                                                Ask every customer with your QR
                                            </Link>
                                        </p>
                                    )}
                                    <p className="mt-3 text-body">
                                        You usually rank higher close to your door. Google also weighs how well you match the search, and how well known you are.
                                    </p>
                                </div>
                            </div>
                        ) : (
                            <p>No check of “{term}” yet.</p>
                        )}
                        <div className="mt-5 flex flex-wrap items-start gap-3 border-t border-line pt-4">
                            <Action path={`/api/shops/${shop.id}/scan`} body={{ term }} busy="Checking 25 places. Up to a minute…" disabled={!configured.ranks()}>
                                {now ? "Check again" : "Check it now"} ({COIN_COSTS.RANK} coins)
                            </Action>
                            <Action path={`/api/shops/${shop.id}/terms`} method="DELETE" body={{ text: term }} look="quiet" confirm="Stop tracking it and delete its past checks?">
                                Remove this search
                            </Action>
                        </div>
                    </Card>
                )}

                {rivals.length > 0 && (
                    <Card>
                        <h2 className="text-lg font-bold">Who you are up against</h2>
                        <p className="text-body">The businesses that showed up most for “{term}”.</p>
                        <div className="mt-3">
                            <table className="w-full text-left">
                                <thead className="text-sm text-quiet">
                                    <tr>
                                        <th className="pb-2 font-semibold">Business</th>
                                        <th className="pb-2 text-right font-semibold">Average</th>
                                        <th className="hidden pb-2 text-right font-semibold sm:table-cell">Above you at</th>
                                        <th className="pb-2 text-right font-semibold">Stars</th>
                                        <th className="pb-2 text-right font-semibold">Reviews</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-line tabular-nums">
                                    <tr className="bg-brand-soft font-semibold">
                                        <td className="rounded-l-md py-2 pl-2">{shop.name} (you)</td>
                                        <td className="py-2 text-right">{now.average}</td>
                                        <td className="hidden sm:table-cell" />
                                        <td className="py-2 text-right">{now.rating ?? "–"}</td>
                                        <td className="rounded-r-md py-2 pr-2 text-right">{now.reviews ?? "–"}</td>
                                    </tr>
                                    {rivals.map((r) => (
                                        <tr key={r.placeId}>
                                            <td className="py-2 pl-2">
                                                {r.name}
                                                {r.category && <span className="block text-sm text-quiet">{r.category}</span>}
                                            </td>
                                            <td className="py-2 text-right">{r.average}</td>
                                            <td className="hidden py-2 text-right sm:table-cell">
                                                {r.above} of {cellsOf(now).length}
                                            </td>
                                            <td className="py-2 text-right">{r.rating ?? "–"}</td>
                                            <td className="py-2 pr-2 text-right">{r.reviews}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </Card>
                )}

                {history.length > 1 && (
                    <Card>
                        <h2 className="text-lg font-bold">Past checks</h2>
                        <ul className="mt-2 divide-y divide-line">
                            {history.slice(0, 26).map((s, i) => (
                                <li key={s.id}>
                                    <Link
                                        href={`/dashboard/ranking?q=${encodeURIComponent(term!)}&check=${s.id}`}
                                        aria-current={i === shown ? "true" : undefined}
                                        className={cn("grid grid-cols-[6.5rem_1fr_auto] items-center gap-3 py-2.5 hover:text-brand", i === shown && "font-semibold")}
                                    >
                                        <span>{formatDate(s.createdAt)}</span>
                                        <span aria-hidden className="h-2.5 overflow-hidden rounded-full bg-ground">
                                            <span className="block h-full rounded-full bg-brand" style={{ width: `${(100 * s.top3) / s.size ** 2}%` }} />
                                        </span>
                                        <span className="tabular-nums">
                                            Top 3 at {s.top3} of {s.size ** 2}
                                        </span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </Card>
                )}

                {terms.length < limit ? (
                    <AddTerm shopId={shop.id} first={terms.length === 0} ai={configured.ai()} left={limit - terms.length} />
                ) : (
                    <p className="text-body">
                        Your {PLANS[plan.id].name} plan tracks {limit === 1 ? "one search" : `${limit} searches`}.{" "}
                        {plan.id !== "enterprise" && (
                            <Link href="/dashboard/billing" className="text-brand underline">
                                Track more
                            </Link>
                        )}
                    </p>
                )}
                <Reach shopId={shop.id} radius={shop.rankRadius} />
                <p className="text-sm text-quiet">
                    Positions come from a service that reads Google Maps like a phone at each place. A real customer can see a slightly different order, because Google also
                    uses their own history. <a href="https://support.google.com/business/answer/7091" className="underline" target="_blank" rel="noopener">How Google decides</a>
                </p>
            </div>
        </>
    );
}

function Stat({ label, value }: { label: string; value: string }) {
    return (
        <div className="flex flex-col-reverse justify-end">
            <dt className="text-body">{label}</dt>
            <dd className="text-3xl font-extrabold tracking-tight">{value}</dd>
        </div>
    );
}
