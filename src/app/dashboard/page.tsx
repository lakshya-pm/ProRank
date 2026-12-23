import Link from "next/link";
import { ArrowRight, Check, ExternalLink } from "lucide-react";
import prisma from "@/lib/prisma";
import { activePlan } from "@/lib/billing";
import { configured } from "@/lib/env";
import { requireShop } from "@/lib/dashboard";
import { growthPlan, shopActivity } from "@/lib/growth";
import { PLANS } from "@/lib/plans";
import { getPlace } from "@/lib/places";
import { eventTotals } from "@/lib/shops";
import { formatDate } from "@/lib/utils";
import { Action } from "@/components/action";
import { Card, LinkButton, Note } from "@/components/ui";
import { Chat } from "./chat";

export default async function DashboardHome() {
    const { user, shop } = await requireShop();
    const [activity, totals, plan, log, chat, place] = await Promise.all([
        shopActivity(shop),
        eventTotals(shop.id, 30),
        activePlan(shop.ownerId),
        prisma.agentLog.findMany({ where: { shopId: shop.id }, orderBy: { createdAt: "desc" }, take: 6 }),
        prisma.chatMessage.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 10 }),
        shop.googlePlaceId && configured.places() ? getPlace(shop.googlePlaceId).catch(() => null) : null,
    ]);
    const { score, tasks } = growthPlan(shop, { ...activity, place });
    const todo = tasks.filter((t) => !t.done);
    const contacts = totals.current.WHATSAPP_TAP + totals.current.CALL_TAP + totals.current.DIRECTIONS_TAP;
    const hasAutopilot = PLANS[plan.id].autopilot;
    const page = `/m/${shop.market.slug}/${shop.slug}`;

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-bold leading-tight">{shop.name}</h1>
                    <p className="text-body">
                        {shop.market.name}, {shop.market.city}
                    </p>
                </div>
                <LinkButton href={page} target="_blank" look="plain">
                    See your page <ExternalLink className="size-4" aria-hidden />
                </LinkButton>
            </div>

            {shop.status === "DRAFT" && (
                <Note tone="warn" className="flex flex-wrap items-center justify-between gap-3">
                    <span>Your shop is not in the market yet. Send it to us when your number and address are right.</span>
                    <Action path={`/api/shops/${shop.id}/submit`} busy="Sending…">
                        Put my shop in the market
                    </Action>
                </Note>
            )}
            {shop.status === "PENDING" && <Note>We are checking your shop. It goes live after that, usually within a day.</Note>}
            {shop.status === "REJECTED" && (
                <Note tone="bad" className="space-y-3">
                    <p>We could not put your shop live{shop.reviewNote ? `: ${shop.reviewNote}` : "."}</p>
                    <Action path={`/api/shops/${shop.id}/submit`} look="plain">
                        I fixed it, check again
                    </Action>
                </Note>
            )}
            {shop.status === "SUSPENDED" && (
                <Note tone="bad">Your shop page was taken down{shop.reviewNote ? `: ${shop.reviewNote}` : "."} Write to support@prorank.in.</Note>
            )}

            <Card>
                <h2 className="text-lg font-bold">Last 30 days</h2>
                <dl className="mt-3 grid grid-cols-3 gap-3">
                    {[
                        ["Saw your page", totals.current.PAGE_VIEW],
                        ["Contacted you", contacts],
                        ["Scanned your QR", totals.current.QR_SCAN],
                    ].map(([label, value]) => (
                        <div key={label} className="flex flex-col-reverse justify-end">
                            <dt className="leading-snug text-body">{label}</dt>
                            <dd className="text-3xl font-bold">{value}</dd>
                        </div>
                    ))}
                </dl>
                <Link href="/dashboard/numbers" className="mt-3 inline-block text-brand hover:underline">
                    See all numbers
                </Link>
            </Card>

            <Card>
                <div className="flex items-baseline justify-between">
                    <h2 className="text-lg font-bold">What to do next</h2>
                    <p className="text-body">
                        Profile <b className="text-ink">{score}</b>/100
                    </p>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-ground" aria-hidden>
                    <div className="h-full bg-brand" style={{ width: `${score}%` }} />
                </div>
                {todo.length === 0 ? (
                    <p className="mt-4 flex items-center gap-2">
                        <Check className="size-5 text-brand" aria-hidden /> Everything is done for this week.
                    </p>
                ) : (
                    <ul className="mt-2 divide-y divide-line">
                        {todo.slice(0, 5).map((t) => (
                            <li key={t.id}>
                                <Link href={t.href} className="flex items-center gap-3 py-3 hover:text-brand">
                                    <span className="flex-1">
                                        <span className="block font-medium">{t.title}</span>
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
                {hasAutopilot ? (
                    <>
                        <p className="mt-1 text-body">
                            Every day ProRank checks your Google reviews and writes replies, and once a week it writes a post.{" "}
                            <Link href="/dashboard/shop#autopilot" className="text-brand underline">
                                Choose what it may send by itself
                            </Link>
                        </p>
                        {log.length > 0 && (
                            <ul className="mt-3 divide-y divide-line">
                                {log.map((l) => (
                                    <li key={l.id} className="py-2">
                                        <span className="font-medium">{l.title}</span>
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
                        <p className="mt-1 text-body">
                            On the Shop plan, ProRank writes a post every week and drafts a reply to every Google review. You only check and send.
                        </p>
                        <LinkButton href="/dashboard/billing" look="plain" className="mt-3">
                            See the Shop plan
                        </LinkButton>
                    </>
                )}
            </Card>

            <Chat shopId={shop.id} history={chat.reverse().map((m) => ({ id: m.id, role: m.role, content: m.content }))} />
        </div>
    );
}
