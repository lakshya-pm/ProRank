import type { Metadata } from "next";
import prisma from "@/lib/prisma";
import { activePlan, currencyFor, setupPaid } from "@/lib/billing";
import { myShops, requireUser } from "@/lib/dashboard";
import { configured } from "@/lib/env";
import { COIN_COSTS, PLANS, smallMoney } from "@/lib/plans";
import { formatDate } from "@/lib/utils";
import { Card, Note, PageTitle } from "@/components/ui";
import { Buy } from "./buy";

export const metadata: Metadata = { title: "Plan & coins" };

export default async function BillingPage() {
    const user = await requireUser();
    const { activeId } = await myShops();
    const [plan, history, shop] = await Promise.all([
        activePlan(user.id),
        prisma.transaction.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 30 }),
        activeId ? prisma.shop.findUnique({ where: { id: activeId }, select: { name: true, ownerId: true, owner: { select: { coinBalance: true } } } }) : null,
    ]);
    const currency = await currencyFor(user);
    const paid = await setupPaid(user.id, currency);
    const others = shop && shop.ownerId !== user.id ? { ...shop, plan: await activePlan(shop.ownerId) } : null;
    return (
        <>
            <PageTitle title="Plan and coins" />
            <div className="space-y-5">
                {others && (
                    <Note>
                        {others.name} belongs to its owner: {PLANS[others.plan.id].name} plan, {others.owner.coinBalance} coins. They pay from their own sign-in, or in cash or UPI to us. What you buy below is for your own account.
                    </Note>
                )}
                <Card className="grid grid-cols-2 gap-4">
                    <div>
                        <p className="text-body">Your plan</p>
                        <p className="text-2xl font-bold">{PLANS[plan.id].name}</p>
                        {plan.endsAt && <p className="text-body">Until {formatDate(plan.endsAt)}. It does not renew by itself.</p>}
                    </div>
                    <div>
                        <p className="text-body">Coins</p>
                        <p className="text-2xl font-bold">{user.coinBalance}</p>
                        <p className="text-body">
                            A post costs {COIN_COSTS.CAPTION}, a review reply {COIN_COSTS.REPLY}, an extra rank map {COIN_COSTS.RANK}, a picture {COIN_COSTS.IMAGE}.
                        </p>
                    </div>
                </Card>
                <Buy plan={plan.id} online={configured.payments()} currency={currency} setupPaid={paid} />
                {history.length > 0 && (
                    <Card>
                        <h2 className="text-lg font-bold">History</h2>
                        <ul className="mt-2 divide-y divide-line">
                            {history.map((t) => (
                                <li key={t.id} className="flex items-baseline justify-between gap-3 py-2">
                                    <span>
                                        {t.description} <span className="block text-sm text-quiet">{formatDate(t.createdAt)}</span>
                                    </span>
                                    <span className="text-right">
                                        {t.amount > 0 && <span className="block">{smallMoney(t.amount, t.currency)}</span>}
                                        {t.coins !== 0 && (
                                            <span className="block text-body">
                                                {t.coins > 0 ? "+" : ""}
                                                {t.coins} coins
                                            </span>
                                        )}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </Card>
                )}
            </div>
        </>
    );
}
