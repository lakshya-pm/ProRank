import type { Metadata } from "next";
import prisma from "@/lib/prisma";
import { isPartner } from "@/lib/auth";
import { requireUser } from "@/lib/dashboard";
import { isPlanId, PLANS } from "@/lib/plans";
import { change } from "@/lib/ranking";
import { listingOf } from "@/lib/scans";
import { managedShopsWhere } from "@/lib/shops";
import { formatDate } from "@/lib/utils";
import { Card, Empty, LinkButton, PageTitle } from "@/components/ui";
import { OpenShop } from "../open-shop";

export const metadata: Metadata = { title: "All businesses" };

/** Every location of one owner, or every business a partner looks after, side by side. */
export default async function LocationsPage() {
    const user = await requireUser();
    const partner = isPartner(user);
    const shops = await prisma.shop.findMany({
        where: managedShopsWhere(user),
        orderBy: { createdAt: "asc" },
        include: {
            owner: { select: { phone: true, subscription: true } },
            terms: { orderBy: { createdAt: "asc" }, take: 1 },
            scans: { orderBy: { createdAt: "desc" }, take: 40, select: { term: true, top3: true, found: true, average: true, size: true, createdAt: true } },
            _count: { select: { conversations: { where: { needsOwner: true } } } },
        },
    });
    return (
        <>
            <PageTitle
                title="All businesses"
                action={
                    <span className="flex flex-wrap gap-2">
                        {partner && <LinkButton href="/dashboard/new?for=owner">Add one for an owner</LinkButton>}
                        <LinkButton href="/dashboard/new" look="plain">
                            Add my own
                        </LinkButton>
                    </span>
                }
            />
            {shops.length === 0 ? (
                <Empty title="No businesses yet">Add the first one while you are with its owner. It takes about five minutes.</Empty>
            ) : (
                <ul className="space-y-3">
                    {shops.map((s) => {
                        const term = s.terms[0]?.text;
                        const [now, before] = s.scans.filter((x) => x.term === term);
                        const listing = listingOf(s);
                        const sub = s.owner.subscription;
                        const paid = sub && sub.endDate > new Date() && isPlanId(sub.planId) ? `${PLANS[sub.planId].name} until ${formatDate(sub.endDate)}` : "Free plan";
                        return (
                            <li key={s.id}>
                                <Card className="flex flex-wrap items-center justify-between gap-3">
                                    <div>
                                        <h2 className="font-bold">
                                            {s.name} <span className="font-normal text-body">{s.city}</span>
                                        </h2>
                                        <p>
                                            {now ? `“${term}”: top 3 at ${now.top3} of ${now.size ** 2} places` : "No rank check yet"}
                                            {now && before && <span className="text-body">. {change(now, before)?.text}</span>}
                                        </p>
                                        <p className="text-body">
                                            {[
                                                listing && (listing.rating ? `${listing.rating} stars, ${listing.reviews} reviews` : "No reviews"),
                                                s._count.conversations > 0 && `${s._count.conversations} ${s._count.conversations === 1 ? "chat" : "chats"} waiting`,
                                                s.ownerId !== user.id && s.owner.phone,
                                                paid,
                                                !s.isActive && "Paused",
                                            ]
                                                .filter(Boolean)
                                                .join(" · ")}
                                        </p>
                                    </div>
                                    <OpenShop id={s.id} />
                                </Card>
                            </li>
                        );
                    })}
                </ul>
            )}
        </>
    );
}
