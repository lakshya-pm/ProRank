"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { api } from "@/lib/client";
import { COIN_PACKS, money, PLANS, smallMoney, type Currency, type PlanId } from "@/lib/plans";
import { Button, Card, Note } from "@/components/ui";

interface Checkout {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
}
declare global {
    interface Window {
        Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
    }
}

const loadCheckout = () =>
    new Promise<boolean>((resolve) => {
        if (window.Razorpay) return resolve(true);
        const script = document.createElement("script");
        script.src = "https://checkout.razorpay.com/v1/checkout.js";
        script.onload = () => resolve(true);
        script.onerror = () => resolve(false);
        document.body.append(script);
    });

interface Props {
    plan: PlanId;
    online: boolean;
    currency: Currency;
    /** Setup fees already paid, in paise or cents. */
    setupPaid: number;
}

export function Buy({ plan, online, currency, setupPaid }: Props) {
    const router = useRouter();
    const [months, setMonths] = useState(1);
    const [busy, setBusy] = useState("");
    const [message, setMessage] = useState<{ tone: "info" | "bad"; text: string } | null>(null);
    const fail = (text: string) => {
        setBusy("");
        setMessage({ tone: "bad", text });
    };

    const buy = async (kind: "COINS" | "PLAN", itemId: string) => {
        setBusy(itemId);
        setMessage(null);
        const order = await api<{ orderId: string; amount: number; currency: string; label: string; keyId: string }>("/api/payments/order", {
            body: { kind, itemId, ...(kind === "PLAN" ? { months } : {}) },
        });
        if (!order.success) return fail(order.error);
        if (!(await loadCheckout()) || !window.Razorpay) return fail("The payment page did not open. Please check your internet.");
        new window.Razorpay({
            key: order.keyId,
            order_id: order.orderId,
            amount: order.amount,
            currency: order.currency,
            name: "ProRank",
            description: order.label,
            theme: { color: "#047857" },
            modal: { ondismiss: () => setBusy("") },
            handler: async (paid: Checkout) => {
                const result = await api("/api/payments/verify", {
                    body: { orderId: paid.razorpay_order_id, paymentId: paid.razorpay_payment_id, signature: paid.razorpay_signature },
                });
                if (!result.success) return fail(result.error);
                setBusy("");
                setMessage({ tone: "info", text: `Paid. ${order.label} added to your account.` });
                router.refresh();
            },
        }).open();
    };

    return (
        <>
            {!online && <Note>Online payment is not open yet. Write to founder@prorank.in to pay by UPI, bank transfer or cash, and we switch your plan on.</Note>}
            {message && <Note tone={message.tone}>{message.text}</Note>}
            <Card>
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-lg font-bold">Plans</h2>
                    <select aria-label="Pay for" value={months} onChange={(e) => setMonths(Number(e.target.value))} className="min-h-11 rounded-lg border border-line bg-paper px-3">
                        {[1, 3, 6, 12].map((m) => (
                            <option key={m} value={m}>
                                {m === 1 ? "1 month" : `${m} months`}
                            </option>
                        ))}
                    </select>
                </div>
                <div className="mt-4 grid gap-6 sm:grid-cols-2 sm:gap-0 sm:divide-x sm:divide-line">
                    {(["starter", "full"] as const).map((id) => {
                        const { monthly, setup } = PLANS[id].price[currency];
                        const due = Math.max(0, setup * 100 - setupPaid);
                        return (
                            <div key={id} className="flex flex-col sm:px-5 sm:first:pl-0 sm:last:pr-0">
                                <h3 className="font-bold">{PLANS[id].name}</h3>
                                <p className="text-2xl font-extrabold tracking-tight">
                                    {money(monthly, currency)}
                                    <span className="text-base font-normal tracking-normal text-body"> a month</span>
                                </p>
                                <p className="text-body">{due > 0 ? `and ${smallMoney(due, currency)} once for setup` : "Setup is already paid"}</p>
                                <ul className="mb-4 mt-3 flex-1 space-y-1">
                                    {PLANS[id].features.map((f) => (
                                        <li key={f} className="flex gap-2 leading-snug">
                                            <Check className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden /> {f}
                                        </li>
                                    ))}
                                </ul>
                                <Button disabled={!online || !!busy} onClick={() => buy("PLAN", id)} look={id === "full" ? "primary" : "plain"}>
                                    {busy === id ? "Opening…" : `${plan === id ? "Add time" : "Pay"}: ${smallMoney(monthly * months * 100 + due, currency)}`}
                                </Button>
                            </div>
                        );
                    })}
                </div>
                <p className="mt-5 border-t border-line pt-4 text-body">
                    Three or more locations?{" "}
                    <a href="mailto:founder@prorank.in" className="text-brand underline">
                        Ask us for one price
                    </a>
                </p>
            </Card>
            <Card>
                <h2 className="text-lg font-bold">Coins</h2>
                <p className="text-body">For AI writing, pictures and extra rank maps. They do not expire.</p>
                <ul className="mt-2 divide-y divide-line">
                    {COIN_PACKS.map((p) => (
                        <li key={p.id} className="flex items-center justify-between gap-3 py-3">
                            <span>
                                <b>{p.coins.toLocaleString("en-IN")} coins</b> for {money(p[currency], currency)}
                            </span>
                            <Button look="plain" disabled={!online || !!busy} onClick={() => buy("COINS", p.id)}>
                                {busy === p.id ? "Opening…" : "Buy"}
                            </Button>
                        </li>
                    ))}
                </ul>
            </Card>
        </>
    );
}
