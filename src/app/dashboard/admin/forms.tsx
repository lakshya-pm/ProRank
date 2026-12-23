"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";
import { COIN_PACKS, money, PLANS, smallMoney } from "@/lib/plans";
import { Button, Card, Field, inputClass, Note } from "@/components/ui";

export function PaymentForm() {
    const router = useRouter();
    const [method, setMethod] = useState("UPI");
    const [item, setItem] = useState("PLAN:full");
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState<{ tone: "info" | "bad"; text: string } | null>(null);
    return (
        <Card>
            <h2 className="text-lg font-bold">Record a payment taken in person</h2>
            <p className="text-body">The plan or coins are added at once. Do this only after you have the money.</p>
            <form
                className="mt-3 grid gap-4 sm:grid-cols-2"
                onSubmit={async (e) => {
                    e.preventDefault();
                    const form = e.currentTarget;
                    const data = Object.fromEntries(new FormData(form)) as Record<string, string>;
                    const [kind, itemId] = item.split(":");
                    setBusy(true);
                    const result = await api<{ amount: number; currency: string }>("/api/admin/payments", {
                        body: { phone: data.phone, method, reference: data.reference, kind, itemId, ...(kind === "PLAN" ? { months: Number(data.months) } : {}), ...(data.amount ? { amount: Number(data.amount) } : {}) },
                    });
                    setBusy(false);
                    if (!result.success) return setMessage({ tone: "bad", text: result.error });
                    setMessage({ tone: "info", text: `Recorded ${smallMoney(result.amount, result.currency)} from ${data.phone}.` });
                    form.reset();
                    router.refresh();
                }}
            >
                <Field label="Owner's mobile number">
                    <input name="phone" type="tel" required className={inputClass} />
                </Field>
                <Field label="Paid for">
                    <select value={item} onChange={(e) => setItem(e.target.value)} className={inputClass}>
                        {(["starter", "full"] as const).map((id) => (
                            <option key={id} value={`PLAN:${id}`}>
                                {PLANS[id].name}, {money(PLANS[id].price.INR.monthly, "INR")} a month
                            </option>
                        ))}
                        <option value="PLAN:enterprise">Enterprise, agreed price</option>
                        {COIN_PACKS.map((p) => (
                            <option key={p.id} value={`COINS:${p.id}`}>
                                {p.coins} coins, {money(p.INR, "INR")}
                            </option>
                        ))}
                    </select>
                </Field>
                {item.startsWith("PLAN") && (
                    <>
                        <Field label="Months">
                            <input name="months" type="number" min={1} max={12} defaultValue={1} required className={inputClass} />
                        </Field>
                        <Field label={item === "PLAN:enterprise" ? "Total they paid" : "Total, if you agreed another price"} hint="The whole amount, with setup. Empty means the list price plus any setup still due.">
                            <input name="amount" type="number" min={1} step="any" required={item === "PLAN:enterprise"} className={inputClass} />
                        </Field>
                    </>
                )}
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

/** Links a WhatsApp number to the business's assistant. Needs the number's ID from Meta. */
export function WhatsAppForm({ shopId, connected }: { shopId: string; connected: boolean }) {
    const router = useRouter();
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState<{ tone: "info" | "bad"; text: string } | null>(null);
    return (
        <details className="w-full">
            <summary className="inline-flex min-h-11 items-center font-semibold text-brand">{connected ? "WhatsApp connected" : "Connect WhatsApp"}</summary>
            <form
                className="grid gap-4 rounded-lg bg-ground p-4 sm:grid-cols-2"
                onSubmit={async (e) => {
                    e.preventDefault();
                    const { phoneId, token } = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
                    setBusy(true);
                    const result = await api<{ number: string; name: string }>(`/api/shops/${shopId}/whatsapp`, { body: { phoneId, ...(token ? { token } : {}) } });
                    setBusy(false);
                    if (!result.success) return setMessage({ tone: "bad", text: result.error });
                    setMessage({ tone: "info", text: `Connected ${result.number} ${result.name}. The assistant is on.` });
                    router.refresh();
                }}
            >
                <Field label="Phone number ID" hint="From Meta's WhatsApp Manager. It is not the phone number.">
                    <input name="phoneId" required inputMode="numeric" className={inputClass} />
                </Field>
                <Field label="Access token (optional)" hint="Only when the number is outside ProRank's own WhatsApp account.">
                    <input name="token" type="password" autoComplete="off" className={inputClass} />
                </Field>
                <div className="space-y-3 sm:col-span-2">
                    {message && <Note tone={message.tone}>{message.text}</Note>}
                    <Button type="submit" disabled={busy}>
                        {busy ? "Checking with WhatsApp…" : connected ? "Replace" : "Connect"}
                    </Button>
                </div>
            </form>
        </details>
    );
}
