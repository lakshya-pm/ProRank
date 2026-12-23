import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import prisma from "@/lib/prisma";
import { isAdmin } from "@/lib/auth";
import { requireUser } from "@/lib/dashboard";
import { daysAgo, formatDate, paise } from "@/lib/utils";
import { Action } from "@/components/action";
import { Card, LinkButton, PageTitle } from "@/components/ui";
import { OpenShop } from "../open-shop";
import { MarketForm, PaymentForm, TurnDown } from "./forms";

export const metadata: Metadata = { title: "Admin" };

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
    const user = await requireUser();
    if (!isAdmin(user)) notFound();
    const q = ((await searchParams).q || "").trim().slice(0, 60);
    const has = { contains: q, mode: "insensitive" as const };
    const [pending, shops, markets, applications, paid, live, paying] = await Promise.all([
        prisma.shop.findMany({
            where: { status: "PENDING" },
            orderBy: { updatedAt: "asc" },
            include: { market: true, owner: { select: { phone: true, email: true } }, products: { take: 8, orderBy: { sort: "asc" } } },
        }),
        prisma.shop.findMany({
            where: { status: { not: "PENDING" }, ...(q ? { OR: [{ name: has }, { owner: { phone: has } }] } : {}) },
            orderBy: { createdAt: "desc" },
            take: 30,
            include: { market: true, owner: { select: { phone: true } } },
        }),
        prisma.market.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { shops: { where: { status: "LIVE", isExample: false } } } } } }),
        prisma.franchiseApplication.findMany({ where: { status: { in: ["PENDING", "CONTACTED"] } }, orderBy: { createdAt: "asc" } }),
        prisma.paymentOrder.aggregate({ where: { status: "PAID", paidAt: { gte: daysAgo(30) } }, _sum: { amount: true }, _count: true }),
        prisma.shop.count({ where: { status: "LIVE", isExample: false } }),
        prisma.subscription.count({ where: { status: "ACTIVE", endDate: { gt: new Date() }, planId: { in: ["shop", "plus"] } } }),
    ]);

    return (
        <>
            <PageTitle title="Admin" action={<LinkButton href="/dashboard/new?for=shopkeeper">Add a shop in person</LinkButton>}>
                {live} live {live === 1 ? "shop" : "shops"}, {paying} paying. {paise(paid._sum.amount || 0)} received in the last 30 days.
            </PageTitle>
            <div className="space-y-5">
                <Card>
                    <h2 className="text-lg font-bold">Waiting for your check ({pending.length})</h2>
                    {pending.length === 0 && <p className="text-body">Nothing is waiting.</p>}
                    <ul className="divide-y divide-line">
                        {pending.map((s) => (
                            <li key={s.id} className="py-4">
                                <p className="font-bold">
                                    <Link href={`/m/${s.market.slug}/${s.slug}`} target="_blank" className="hover:underline">
                                        {s.name}
                                    </Link>
                                </p>
                                <p className="text-body">
                                    {[s.market.name, s.shopNumber && `Shop ${s.shopNumber}`, s.lane, s.category].filter(Boolean).join(" · ")}
                                </p>
                                <p className="text-body">
                                    Signs in with {s.owner.phone.startsWith("email_") ? s.owner.email : s.owner.phone}. WhatsApp {s.whatsapp || "not given"}.
                                </p>
                                {s.products.length > 0 && <p className="text-body">Sells {s.products.map((p) => p.name).join(", ")}</p>}
                                <div className="mt-3 flex flex-wrap items-start gap-2">
                                    <Action path={`/api/admin/shops/${s.id}`} method="PATCH" body={{ status: "LIVE", visited: true }}>
                                        I visited it, put it live
                                    </Action>
                                    <Action path={`/api/admin/shops/${s.id}`} method="PATCH" body={{ status: "LIVE" }} look="plain">
                                        Put it live
                                    </Action>
                                    <TurnDown shopId={s.id} />
                                    <OpenShop id={s.id} />
                                </div>
                            </li>
                        ))}
                    </ul>
                </Card>

                <PaymentForm />

                <Card>
                    <h2 className="text-lg font-bold">Shops</h2>
                    <form className="mt-2 flex gap-2">
                        <input name="q" defaultValue={q} aria-label="Shop name or mobile number" placeholder="Shop name or mobile number" className="min-h-11 w-full rounded-md border border-[#b9c4be] px-3" />
                        <button className="min-h-11 rounded-md border border-line px-4 font-medium">Find</button>
                    </form>
                    <ul className="mt-2 divide-y divide-line">
                        {shops.map((s) => (
                            <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                                <span>
                                    <b>{s.name}</b> {s.isExample && <span className="text-warn">(example)</span>}
                                    <span className="block text-body">
                                        {s.market.name} · {s.owner.phone} · {s.status.toLowerCase()}
                                        {s.visitedAt && ` · visited ${formatDate(s.visitedAt)}`}
                                    </span>
                                </span>
                                <span className="flex flex-wrap gap-2">
                                    {s.status === "LIVE" && !s.visitedAt && !s.isExample && (
                                        <Action path={`/api/admin/shops/${s.id}`} method="PATCH" body={{ visited: true }} look="plain">
                                            Mark visited
                                        </Action>
                                    )}
                                    {s.status === "LIVE" && (
                                        <Action path={`/api/admin/shops/${s.id}`} method="PATCH" body={{ status: "SUSPENDED" }} look="danger" confirm="Take it down?">
                                            Take down
                                        </Action>
                                    )}
                                    {(s.status === "SUSPENDED" || s.status === "REJECTED") && (
                                        <Action path={`/api/admin/shops/${s.id}`} method="PATCH" body={{ status: "LIVE" }} look="plain">
                                            Put back
                                        </Action>
                                    )}
                                    <OpenShop id={s.id} />
                                </span>
                            </li>
                        ))}
                    </ul>
                </Card>

                {applications.length > 0 && (
                    <Card>
                        <h2 className="text-lg font-bold">Partner applications</h2>
                        <ul className="divide-y divide-line">
                            {applications.map((a) => (
                                <li key={a.id} className="py-3">
                                    <p>
                                        <b>{a.name}</b>, {a.city} · <a href={`tel:+91${a.phone}`} className="text-brand">{a.phone}</a>
                                    </p>
                                    {a.experience && <p className="text-body">{a.experience}</p>}
                                    <div className="mt-2 flex flex-wrap gap-2">
                                        <Action path={`/api/admin/applications/${a.id}`} method="PATCH" body={{ status: "APPROVED" }} confirm="They can then add shops. Approve?">
                                            Approve
                                        </Action>
                                        {a.status === "PENDING" && (
                                            <Action path={`/api/admin/applications/${a.id}`} method="PATCH" body={{ status: "CONTACTED" }} look="plain">
                                                I called them
                                            </Action>
                                        )}
                                        <Action path={`/api/admin/applications/${a.id}`} method="PATCH" body={{ status: "REJECTED" }} look="danger">
                                            Decline
                                        </Action>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </Card>
                )}

                <Card>
                    <h2 className="text-lg font-bold">Markets</h2>
                    <ul className="mb-4 divide-y divide-line">
                        {markets.map((m) => (
                            <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                                <span>
                                    <Link href={`/m/${m.slug}`} className="font-bold hover:underline">
                                        {m.name}
                                    </Link>
                                    , {m.city} <span className="text-body">· {m._count.shops} live</span>
                                </span>
                                <Action
                                    path="/api/admin/markets"
                                    body={{ id: m.id, name: m.name, city: m.city, state: m.state, isActive: !m.isActive }}
                                    look="plain"
                                    confirm={m.isActive ? "Hide this market and its shops?" : undefined}
                                >
                                    {m.isActive ? "Hide" : "Show"}
                                </Action>
                            </li>
                        ))}
                    </ul>
                    <MarketForm />
                </Card>
            </div>
        </>
    );
}
