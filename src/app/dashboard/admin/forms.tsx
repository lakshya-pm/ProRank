"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";
import { COIN_PACKS, PLANS } from "@/lib/plans";
import { paise, rupees } from "@/lib/utils";
import { Button, Card, Field, inputClass, Note } from "@/components/ui";

export function TurnDown({ shopId }: { shopId: string }) {
    const router = useRouter();
    const [note, setNote] = useState<string | null>(null);
    if (note === null) {
        return (
            <Button look="danger" onClick={() => setNote("")}>
                Send back
            </Button>
        );
    }
    return (
        <form
            className="flex w-full gap-2"
            onSubmit={async (e) => {
                e.preventDefault();
                const result = await api(`/api/admin/shops/${shopId}`, { method: "PATCH", body: { status: "REJECTED", note } });
                if (result.success) router.refresh();
            }}
        >
            <input autoFocus required maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} aria-label="What should they fix?" placeholder="What should they fix?" className={inputClass} />
            <Button type="submit" look="danger">
                Send
            </Button>
        </form>
    );
}

export function PaymentForm() {
    const router = useRouter();
    const [method, setMethod] = useState("UPI");
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState<{ tone: "info" | "bad"; text: string } | null>(null);
    return (
        <Card>
            <h2 className="text-lg font-bold">Record a cash or UPI payment</h2>
            <p className="text-body">The plan or coins are added at once. Do this only after you have the money.</p>
            <form
                className="mt-3 grid gap-4 sm:grid-cols-2"
                onSubmit={async (e) => {
                    e.preventDefault();
                    const form = e.currentTarget;
                    const data = Object.fromEntries(new FormData(form)) as Record<string, string>;
                    const [kind, itemId, months] = data.item.split(":");
                    setBusy(true);
                    const result = await api<{ amount: number }>("/api/admin/payments", {
                        body: { phone: data.phone, method, reference: data.reference, kind, itemId, ...(months ? { months: Number(months) } : {}) },
                    });
                    setBusy(false);
                    if (!result.success) return setMessage({ tone: "bad", text: result.error });
                    setMessage({ tone: "info", text: `Recorded ${paise(result.amount)} from ${data.phone}.` });
                    form.reset();
                    router.refresh();
                }}
            >
                <Field label="Shopkeeper's mobile number">
                    <input name="phone" type="tel" required className={inputClass} />
                </Field>
                <Field label="Paid for">
                    <select name="item" className={inputClass}>
                        {(["shop", "plus"] as const).flatMap((id) => [
                            <option key={`${id}1`} value={`PLAN:${id}:1`}>
                                {PLANS[id].name}, 1 month, {rupees(PLANS[id].monthly)}
                            </option>,
                            <option key={`${id}12`} value={`PLAN:${id}:12`}>
                                {PLANS[id].name}, 1 year, {rupees(PLANS[id].yearly)}
                            </option>,
                        ])}
                        {COIN_PACKS.map((p) => (
                            <option key={p.id} value={`COINS:${p.id}`}>
                                {p.coins} coins, {rupees(p.price)}
                            </option>
                        ))}
                    </select>
                </Field>
                <Field label="How they paid">
                    <select value={method} onChange={(e) => setMethod(e.target.value)} className={inputClass}>
                        <option value="UPI">UPI</option>
                        <option value="CASH">Cash</option>
                        <option value="BANK">Bank transfer</option>
                    </select>
                </Field>
                {method !== "CASH" && (
                    <Field label="UPI or bank reference number">
                        <input name="reference" required maxLength={60} className={inputClass} />
                    </Field>
                )}
                <div className="space-y-3 sm:col-span-2">
                    {message && <Note tone={message.tone}>{message.text}</Note>}
                    <Button type="submit" disabled={busy}>
                        {busy ? "Saving…" : "Record payment"}
                    </Button>
                </div>
            </form>
        </Card>
    );
}

export function MarketForm() {
    const router = useRouter();
    const [error, setError] = useState("");
    return (
        <details>
            <summary className="font-medium text-brand">Add a market</summary>
            <form
                className="mt-3 grid gap-4 sm:grid-cols-2"
                onSubmit={async (e) => {
                    e.preventDefault();
                    const form = e.currentTarget;
                    const result = await api("/api/admin/markets", { body: Object.fromEntries(new FormData(form)) });
                    if (!result.success) return setError(result.error);
                    setError("");
                    form.reset();
                    router.refresh();
                }}
            >
                <Field label="Market name">
                    <input name="name" required className={inputClass} />
                </Field>
                <Field label="Name in Hindi or the local language">
                    <input name="localName" className={inputClass} />
                </Field>
                <Field label="City">
                    <input name="city" required className={inputClass} />
                </Field>
                <Field label="State">
                    <input name="state" required className={inputClass} />
                </Field>
                <Field label="One or two lines about it" className="sm:col-span-2">
                    <textarea name="description" rows={2} maxLength={500} className={inputClass} />
                </Field>
                <div className="space-y-3 sm:col-span-2">
                    {error && <Note tone="bad">{error}</Note>}
                    <Button type="submit">Add market</Button>
                </div>
            </form>
        </details>
    );
}
