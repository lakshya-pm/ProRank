"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { api } from "@/lib/client";
import { COIN_PACKS, PLANS, planPrice, type PlanId } from "@/lib/plans";
import { cn, rupees } from "@/lib/utils";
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

export function Buy({ plan, online }: { plan: PlanId; online: boolean }) {
    const router = useRouter();
    const [months, setMonths] = useState<1 | 12>(1);
    const [busy, setBusy] = useState("");
    const [message, setMessage] = useState<{ tone: "info" | "bad"; text: string } | null>(null);
    const fail = (text: string) => {
        setBusy("");
        setMessage({ tone: "bad", text });
    };

    const buy = async (kind: "COINS" | "PLAN", itemId: string) => {
        setBusy(itemId);
        setMessage(null);
        const order = await api<{ orderId: string; amount: number; label: string; keyId: string }>("/api/payments/order", {
            body: { kind, itemId, ...(kind === "PLAN" ? { months } : {}) },
        });
        if (!order.success) return fail(order.error);
        if (!(await loadCheckout()) || !window.Razorpay) return fail("The payment page did not open. Please check your internet.");
        new window.Razorpay({
            key: order.keyId,
            order_id: order.orderId,
            amount: order.amount,
            currency: "INR",
            name: "ProRank",
            description: order.label,
            theme: { color: "#0b6b4f" },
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
            {!online && <Note>Online payment is not open yet. Pay us by UPI or cash, and we switch your plan on.</Note>}
            {message && <Note tone={message.tone}>{message.text}</Note>}
            <Card>
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-lg font-bold">Plans</h2>
                    <div className="flex rounded-md border border-line p-0.5" role="group" aria-label="Pay for">
                        {([1, 12] as const).map((m) => (
                            <button
                                key={m}
                                type="button"
                                aria-pressed={months === m}
                                onClick={() => setMonths(m)}
                                className={cn("min-h-10 rounded px-4", months === m && "bg-brand text-white")}
                            >
                                {m === 1 ? "1 month" : "1 year"}
                            </button>
                        ))}
                    </div>
                </div>
                <div className="mt-4 grid gap-6 sm:grid-cols-2 sm:gap-0 sm:divide-x sm:divide-line">
                    {(["shop", "plus"] as const).map((id) => (
                        <div key={id} className="flex flex-col sm:px-5 sm:first:pl-0 sm:last:pr-0">
                            <h3 className="font-bold">{PLANS[id].name}</h3>
                            <p className="text-2xl font-bold">
                                {rupees(planPrice(id, months))}
                                <span className="text-base font-normal text-body"> for {months === 1 ? "1 month" : "1 year"}</span>
                            </p>
                            <ul className="mb-4 mt-2 flex-1 space-y-1">
                                {PLANS[id].features.map((f) => (
                                    <li key={f} className="flex gap-2 leading-snug">
                                        <Check className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden /> {f}
                                    </li>
                                ))}
                            </ul>
                            <Button disabled={!online || !!busy} onClick={() => buy("PLAN", id)} look={id === "shop" ? "primary" : "plain"}>
                                {busy === id ? "Opening…" : plan === id ? "Add more time" : `Get ${PLANS[id].name}`}
                            </Button>
                        </div>
                    ))}
                </div>
            </Card>
            <Card>
                <h2 className="text-lg font-bold">Coins</h2>
                <p className="text-body">For AI writing and pictures. They do not expire.</p>
                <ul className="mt-2 divide-y divide-line">
                    {COIN_PACKS.map((p) => (
                        <li key={p.id} className="flex items-center justify-between gap-3 py-3">
                            <span>
                                <b>{p.coins.toLocaleString("en-IN")} coins</b> for {rupees(p.price)}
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
