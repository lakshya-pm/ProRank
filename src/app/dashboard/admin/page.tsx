import type { Metadata } from "next";
import { notFound } from "next/navigation";
import prisma from "@/lib/prisma";
import { isAdmin } from "@/lib/auth";
import { requireUser } from "@/lib/dashboard";
import { configured } from "@/lib/env";
import { isPlanId, PLANS, smallMoney } from "@/lib/plans";
import { daysAgo, formatDate } from "@/lib/utils";
import { Action } from "@/components/action";
import { Card, inputClass, LinkButton, PageTitle } from "@/components/ui";
import { OpenShop } from "../open-shop";
import { PaymentForm, WhatsAppForm } from "./forms";

export const metadata: Metadata = { title: "Admin" };

const SERVICES: [keyof typeof configured, string][] = [
    ["ranks", "Rank maps and the free check"],
    ["ai", "AI writing and the WhatsApp assistant's answers"],
    ["whatsapp", "WhatsApp messages"],
    ["google", "Google profile, reviews and posts"],
    ["meta", "Facebook and Instagram posts"],
    ["payments", "Online payments"],
    ["sms", "Sign-in codes by SMS"],
    ["email", "Sign-in codes, alerts and reports by email"],
    ["images", "AI pictures"],
];

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
    const user = await requireUser();
    if (!isAdmin(user)) notFound();
    const q = ((await searchParams).q || "").trim().slice(0, 60);
    const has = { contains: q, mode: "insensitive" as const };
    const [shops, applications, paid, total, paying] = await Promise.all([
        prisma.shop.findMany({
            where: q ? { OR: [{ name: has }, { owner: { phone: has } }, { owner: { email: has } }] } : {},
            orderBy: { createdAt: "desc" },
            take: 30,
            include: { owner: { select: { phone: true, email: true, subscription: true } } },
        }),
        prisma.franchiseApplication.findMany({ where: { status: { in: ["PENDING", "CONTACTED"] } }, orderBy: { createdAt: "asc" } }),
        prisma.paymentOrder.groupBy({ by: ["currency"], where: { status: "PAID", paidAt: { gte: daysAgo(30) } }, _sum: { amount: true } }),
        prisma.shop.count({ where: { isExample: false } }),
        prisma.subscription.count({ where: { status: "ACTIVE", endDate: { gt: new Date() }, planId: { in: ["starter", "full", "enterprise"] }, user: { shops: { none: { isExample: true } } } } }),
    ]);
    const off = SERVICES.filter(([key]) => !configured[key]());

    return (
        <>
            <PageTitle title="Admin" action={<LinkButton href="/dashboard/new?for=owner">Add a business in person</LinkButton>}>
                {total} {total === 1 ? "business" : "businesses"}, {paying} paying. {paid.map((p) => smallMoney(p._sum.amount || 0, p.currency)).join(" and ") || "Nothing"} received in
                the last 30 days.
            </PageTitle>
            <div className="space-y-5">
                {off.length > 0 && (
                    <Card>
                        <h2 className="text-lg font-bold">Not switched on yet</h2>
                        <p className="text-body">Each needs its keys in the hosting settings. The README lists them.</p>
                        <ul className="mt-2 list-disc pl-5">
                            {off.map(([key, label]) => (
                                <li key={key}>{label}</li>
                            ))}
                        </ul>
                    </Card>
                )}

                <PaymentForm />

                <Card>
                    <h2 className="text-lg font-bold">Businesses</h2>
                    <form className="mt-2 flex gap-2">
                        <input name="q" defaultValue={q} aria-label="Business name, mobile number or email" placeholder="Business name, mobile number or email" className={inputClass} />
                        <button className="min-h-11 rounded-lg border border-line px-4 font-semibold">Find</button>
                    </form>
                    <ul className="mt-2 divide-y divide-line">
                        {shops.map((s) => {
                            const sub = s.owner.subscription;
                            const plan = sub && sub.endDate > new Date() && isPlanId(sub.planId) ? `${PLANS[sub.planId].name} until ${formatDate(sub.endDate)}` : "Free plan";
                            return (
                                <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                                    <span>
                                        <b>{s.name}</b> {s.isExample && <span className="text-warn">(example)</span>}
                                        <span className="block text-body">
                                            {[s.city, s.owner.phone.startsWith("email_") ? s.owner.email : s.owner.phone, plan, !s.isActive && "paused"].filter(Boolean).join(" · ")}
                                        </span>
                                    </span>
                                    <span className="flex flex-wrap gap-2">
                                        <Action
                                            path={`/api/admin/shops/${s.id}`}
                                            method="PATCH"
                                            body={{ isActive: !s.isActive }}
                                            look={s.isActive ? "danger" : "plain"}
                                            confirm={s.isActive ? "Pause this business?" : undefined}
                                        >
                                            {s.isActive ? "Pause" : "Switch on"}
                                        </Action>
                                        <OpenShop id={s.id} />
                                    </span>
                                    <WhatsAppForm shopId={s.id} connected={!!s.waPhoneId} />
                                </li>
                            );
                        })}
                    </ul>
                </Card>

                {applications.length > 0 && (
                    <Card>
                        <h2 className="text-lg font-bold">Partner applications</h2>
                        <ul className="divide-y divide-line">
                            {applications.map((a) => (
                                <li key={a.id} className="py-3">
                                    <p>
                                        <b>{a.name}</b>, {a.city} ·{" "}
                                        <a href={`tel:+91${a.phone}`} className="text-brand">
                                            {a.phone}
                                        </a>
                                    </p>
                                    {a.experience && <p className="text-body">{a.experience}</p>}
                                    <div className="mt-2 flex flex-wrap gap-2">
                                        <Action path={`/api/admin/applications/${a.id}`} method="PATCH" body={{ status: "APPROVED" }} confirm="They can then add businesses. Approve?">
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
            </div>
        </>
    );
}
