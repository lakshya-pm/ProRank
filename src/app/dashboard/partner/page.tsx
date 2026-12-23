import type { Metadata } from "next";
import { notFound } from "next/navigation";
import prisma from "@/lib/prisma";
import { isPartner } from "@/lib/auth";
import { requireUser } from "@/lib/dashboard";
import { isPlanId, PLANS } from "@/lib/plans";
import { formatDate } from "@/lib/utils";
import { Card, Empty, LinkButton, PageTitle } from "@/components/ui";
import { OpenShop } from "../open-shop";

export const metadata: Metadata = { title: "Shops I look after" };

const STATUS = { DRAFT: "Not sent yet", PENDING: "Being checked", LIVE: "Live", REJECTED: "Needs changes", SUSPENDED: "Taken down" };

export default async function PartnerPage() {
    const user = await requireUser();
    if (!isPartner(user)) notFound();
    const shops = await prisma.shop.findMany({
        where: { addedById: user.id, owner: { managedById: user.id } },
        orderBy: { createdAt: "desc" },
        include: { market: true, owner: { select: { phone: true, subscription: true } }, _count: { select: { products: true, messages: { where: { readAt: null } } } } },
    });
    return (
        <>
            <PageTitle title="Shops I look after" action={<LinkButton href="/dashboard/new?for=shopkeeper">Add a shop</LinkButton>}>
                {shops.length} {shops.length === 1 ? "shop" : "shops"}, {shops.filter((s) => s.status === "LIVE").length} live.
            </PageTitle>
            {shops.length === 0 ? (
                <Empty title="No shops yet">Add the first one while you are standing in it. It takes about five minutes.</Empty>
            ) : (
                <Card className="py-1">
                    <ul className="divide-y divide-line">
                        {shops.map((s) => {
                            const sub = s.owner.subscription;
                            const paid = sub && sub.endDate > new Date() && isPlanId(sub.planId) ? `${PLANS[sub.planId].name} until ${formatDate(sub.endDate)}` : "Free plan";
                            return (
                                <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                                    <span>
                                        <b className="block">{s.name}</b>
                                        <span className="block text-body">
                                            {s.market.name} · {s.owner.phone} · {paid}
                                        </span>
                                        <span className="text-body">
                                            {STATUS[s.status]} · {s._count.products} products{s._count.messages > 0 && ` · ${s._count.messages} unread`}
                                        </span>
                                    </span>
                                    <OpenShop id={s.id} />
                                </li>
                            );
                        })}
                    </ul>
                </Card>
            )}
        </>
    );
}
