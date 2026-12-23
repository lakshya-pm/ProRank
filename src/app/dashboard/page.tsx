import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import prisma from "@/lib/prisma";
import { activePlan } from "@/lib/billing";
import { requireShop } from "@/lib/dashboard";
import { growthPlan, shopActivity } from "@/lib/growth";
import { PLANS } from "@/lib/plans";
import { change } from "@/lib/ranking";
import { cellsOf, latestScans, listingOf } from "@/lib/scans";
import { daysUntil, formatDate } from "@/lib/utils";
import { Action } from "@/components/action";
import { RankMap } from "@/components/rank-map";
import { Card, LinkButton, Note } from "@/components/ui";
import { Chat } from "./chat";

export default async function DashboardHome() {
    const { user, shop } = await requireShop();
    const [activity, plan, log, chat, scans] = await Promise.all([
        shopActivity(shop),
        activePlan(shop.ownerId),
        prisma.agentLog.findMany({ where: { shopId: shop.id }, orderBy: { createdAt: "desc" }, take: 6 }),
        prisma.chatMessage.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 10 }),
        latestScans(shop.id),
    ]);
    const { score, tasks } = growthPlan(shop, activity);
    const todo = tasks.filter((t) => !t.done);
    const listing = listingOf(shop);
    // The first search the owner chose, once it has been checked.
    const term = shop.terms.find((t) => scans.has(t.text))?.text;
    const [now, before] = (term && scans.get(term)) || [];
    const moved = now && change(now, before);
    const daysLeft = plan.endsAt && daysUntil(plan.endsAt);

    return (
        <div className="space-y-5">
            <div>
                <h1 className="text-2xl font-extrabold leading-tight tracking-tight">{shop.name}</h1>
                <p className="text-body">{[shop.category, shop.city].filter(Boolean).join(", ")}</p>
            </div>

            {shop.isExample && <Note tone="warn">This is a made-up example business. Its numbers are not real.</Note>}
            {!shop.isActive && <Note tone="bad">This business is paused. Write to founder@prorank.in.</Note>}
            {daysLeft !== null && daysLeft <= 7 && (
                <Note tone="warn" className="flex flex-wrap items-center justify-between gap-3">
                    <span>
                        Your {PLANS[plan.id].name} plan ends on {formatDate(plan.endsAt!)}. It does not renew by itself.
                    </span>
                    <LinkButton href="/dashboard/billing" look="plain">
                        Add more time
                    </LinkButton>
                </Note>
            )}

            <Card>
                {now ? (
                    <div className="grid items-center gap-5 sm:grid-cols-[13rem_1fr]">
                        <RankMap cells={cellsOf(now)} radius={now.radius} small />
                        <div>
                            <h2 className="text-body">
                                When people nearby search <b className="text-ink">“{term}”</b>
                            </h2>
                            <p className="mt-1 text-3xl font-extrabold tracking-tight">
                                Top 3 at {now.top3} of {cellsOf(now).length} places
                            </p>
                            <p className="mt-1 text-body">
                                Average position {now.average}, checked {formatDate(now.createdAt)}.{" "}
                                {moved && <span className={moved.better === null ? "" : moved.better ? "font-semibold text-brand" : "font-semibold text-bad"}>{moved.text}.</span>}
                            </p>
                            {listing && (
                                <p className="mt-1 text-body">
                                    {listing.rating ? `${listing.rating} stars from ${listing.reviews} Google reviews.` : "No Google reviews yet."}
                                </p>
                            )}
                            <LinkButton href="/dashboard/ranking" look="plain" className="mt-4">
                                See the full map
                            </LinkButton>
                        </div>
                    </div>
                ) : (
                    <>
                        <h2 className="text-lg font-bold">Where do you show up on Google Maps?</h2>
                        <p className="mt-1 text-body">
                            We make the same search from 25 places around your business and show your position at each one.
                        </p>
                        <LinkButton href={shop.googlePlaceId ? "/dashboard/ranking" : "/dashboard/connections"} className="mt-4">
                            {shop.googlePlaceId ? "Make my first rank map" : "Find my business on Google Maps"}
                        </LinkButton>
                    </>
                )}
            </Card>

            <Card>
                <div className="flex items-baseline justify-between gap-3">
                    <h2 className="text-lg font-bold">What to do next</h2>
                    {score !== null && (
                        <Link href="/dashboard/profile" className="text-body hover:text-brand">
                            Google listing <b className="text-ink">{score}</b>/100
                        </Link>
                    )}
                </div>
                {todo.length === 0 ? (
                    <p className="mt-3 flex items-center gap-2">
                        <Check className="size-5 text-brand" aria-hidden /> Everything is done for now.
                    </p>
                ) : (
                    <ul className="mt-1 divide-y divide-line">
                        {todo.slice(0, 5).map((t) => (
                            <li key={t.id}>
                                <Link href={t.href} className="flex items-center gap-3 py-3 hover:text-brand">
                                    <span className="flex-1">
                                        <span className="block font-semibold">{t.title}</span>
                                        <span className="block text-body">{t.why}</span>
                                    </span>
                                    <ArrowRight className="size-5 shrink-0 text-brand" aria-hidden />
                                </Link>
                            </li>
                        ))}
                    </ul>
                )}
                {todo.length > 5 && <p className="pt-2 text-body">And {todo.length - 5} more after these.</p>}
            </Card>

            <Card>
                <h2 className="text-lg font-bold">Autopilot</h2>
                {PLANS[plan.id].replies ? (
                    <>
                        <p className="mt-1 text-body">
                            It checks your reviews every day, your rankings every week, and writes what is needed.{" "}
                            <Link href="/dashboard/business#autopilot" className="text-brand underline">
                                Choose what it may send by itself
                            </Link>
                        </p>
                        {log.length > 0 && (
                            <ul className="mt-3 divide-y divide-line">
                                {log.map((l) => (
                                    <li key={l.id} className="py-2">
                                        <span className="font-semibold">{l.title}</span>
                                        <span className="text-quiet"> {formatDate(l.createdAt)}</span>
                                        <span className={`block ${l.status === "failed" ? "text-bad" : "text-body"}`}>{l.details}</span>
                                    </li>
                                ))}
                            </ul>
                        )}
                        <div className="mt-4">
                            <Action path={`/api/shops/${shop.id}/autopilot`} look="plain" busy="Running. This can take a minute…">
                                Run it now
                            </Action>
                        </div>
                    </>
                ) : (
                    <>
                        <p className="mt-1 text-body">On a paid plan ProRank checks your reviews every day and your rankings every week, and writes a reply to every review.</p>
                        <LinkButton href="/dashboard/billing" look="plain" className="mt-3">
                            See the plans
                        </LinkButton>
                    </>
                )}
            </Card>

            <Chat shopId={shop.id} history={chat.reverse().map((m) => ({ id: m.id, role: m.role, content: m.content }))} />
        </div>
    );
}
