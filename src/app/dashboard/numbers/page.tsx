import type { Metadata } from "next";
import prisma from "@/lib/prisma";
import { requireShop } from "@/lib/dashboard";
import { eventTotals, type EventType } from "@/lib/shops";
import { daysAgo } from "@/lib/utils";
import { Card, PageTitle } from "@/components/ui";

export const metadata: Metadata = { title: "Numbers" };

const ROWS: [EventType, string][] = [
    ["PAGE_VIEW", "Saw your page"],
    ["WHATSAPP_TAP", "Pressed WhatsApp"],
    ["CALL_TAP", "Pressed Call"],
    ["DIRECTIONS_TAP", "Asked for directions"],
    ["QR_SCAN", "Scanned your QR code"],
    ["REVIEW_TAP", "Went on to Google reviews"],
];

export default async function NumbersPage() {
    const { shop } = await requireShop();
    const [{ current, previous, daily }, searches] = await Promise.all([
        eventTotals(shop.id, 30),
        prisma.marketSearch.groupBy({
            by: ["term"],
            where: { marketId: shop.marketId, day: { gte: daysAgo(30) } },
            _sum: { count: true },
            orderBy: { _sum: { count: "desc" } },
            take: 15,
        }),
    ]);
    const listed = [shop.name, shop.category, ...shop.products.flatMap((p) => [p.name, p.localName || ""])].join(" ").toLowerCase();
    const most = Math.max(1, ...daily.map((d) => d.views));
    const short = (day: string) => new Date(day).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });

    return (
        <>
            <PageTitle title="Your numbers">The last 30 days. We count taps on your page, not who made them.</PageTitle>
            <div className="space-y-5">
                <Card>
                    <h2 className="font-bold">Page views each day</h2>
                    {current.PAGE_VIEW === 0 ? (
                        <p className="mt-1 text-body">Nobody has opened your page yet. Share its link on your WhatsApp status to start.</p>
                    ) : (
                        <>
                            <div className="mt-4 flex h-36 items-end gap-0.5 border-b border-line" role="img" aria-label={`Page views each day. The busiest day had ${most}.`}>
                                {daily.map((d) => (
                                    <div
                                        key={d.day}
                                        title={`${short(d.day)}: ${d.views} views, ${d.taps} contacts`}
                                        className="flex h-full flex-1 items-end hover:bg-ground"
                                    >
                                        <div className="w-full rounded-t-sm bg-brand" style={{ height: d.views ? `${Math.max(3, (d.views / most) * 100)}%` : 0 }} />
                                    </div>
                                ))}
                            </div>
                            <p className="mt-1 flex justify-between text-[15px] text-quiet">
                                <span>{short(daily[0].day)}</span>
                                <span>Today</span>
                            </p>
                        </>
                    )}
                </Card>
                <Card>
                    <table className="w-full text-left">
                        <thead className="border-b border-line text-body">
                            <tr>
                                <th className="py-2 font-medium">What people did</th>
                                <th className="py-2 text-right font-medium">Last 30 days</th>
                                <th className="py-2 text-right font-medium">30 days before</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-line">
                            {ROWS.map(([type, label]) => (
                                <tr key={type}>
                                    <td className="py-2">{label}</td>
                                    <td className="py-2 text-right font-bold tabular-nums">{current[type]}</td>
                                    <td className="py-2 text-right tabular-nums text-body">{previous[type]}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </Card>
                <Card>
                    <h2 className="font-bold">What buyers searched for in {shop.market.name}</h2>
                    {searches.length === 0 ? (
                        <p className="mt-1 text-body">No searches yet.</p>
                    ) : (
                        <ul className="mt-2 divide-y divide-line">
                            {searches.map((s) => (
                                <li key={s.term} className="flex items-baseline justify-between gap-3 py-2">
                                    <span className="min-w-0 break-words">
                                        {s.term}
                                        {s.term.split(" ").every((w) => listed.includes(w)) && <span className="text-brand"> · you are listed for this</span>}
                                    </span>
                                    <span className="tabular-nums text-body">{s._sum.count}</span>
                                </li>
                            ))}
                        </ul>
                    )}
                </Card>
            </div>
        </>
    );
}
