"use client";

import { useState } from "react";
import { CATEGORIES } from "@/lib/categories";
import { api } from "@/lib/client";
import { Button, Card, Field, inputClass, Note } from "@/components/ui";
import { chooseShop } from "../shell";

interface Props {
    markets: { id: string; name: string; city: string }[];
    forOther: boolean;
    admin: boolean;
    phone: string;
}

export function NewShopForm({ markets, forOther, admin, phone }: Props) {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [owner, setOwner] = useState("");

    if (markets.length === 0) return <Note tone="warn">No market is open yet. {admin ? "Add one on the admin page first." : "Please check back soon."}</Note>;
    return (
        <Card>
            <form
                className="space-y-5"
                onSubmit={async (e) => {
                    e.preventDefault();
                    const { visited, ...fields } = Object.fromEntries(new FormData(e.currentTarget));
                    setBusy(true);
                    setError("");
                    const result = await api<{ shop: { id: string } }>("/api/shops", {
                        body: { ...fields, ...(forOther ? { ownerPhone: owner, visited: visited === "on" } : {}) },
                    });
                    if (!result.success) {
                        setBusy(false);
                        return setError(result.error);
                    }
                    chooseShop(result.shop.id);
                    location.href = "/dashboard/products";
                }}
            >
                {forOther && (
                    <Field label="Shopkeeper's mobile number">
                        <input required type="tel" value={owner} onChange={(e) => setOwner(e.target.value)} className={inputClass} />
                    </Field>
                )}
                <Field label="Shop name">
                    <input name="name" required maxLength={80} className={inputClass} />
                </Field>
                <Field label="Name in Hindi or Marathi (optional)">
                    <input name="localName" maxLength={80} lang="hi" className={inputClass} />
                </Field>
                <div className="grid gap-5 sm:grid-cols-2">
                    <Field label="Market">
                        <select name="marketId" required className={inputClass}>
                            {markets.map((m) => (
                                <option key={m.id} value={m.id}>
                                    {m.name}, {m.city}
                                </option>
                            ))}
                        </select>
                    </Field>
                    <Field label="What does the shop sell?">
                        <select name="category" required defaultValue="" className={inputClass}>
                            <option value="" disabled>
                                Choose
                            </option>
                            {CATEGORIES.map((c) => (
                                <option key={c}>{c}</option>
                            ))}
                        </select>
                    </Field>
                    <Field label="Shop number">
                        <input name="shopNumber" maxLength={40} className={inputClass} />
                    </Field>
                    <Field label="Lane or section">
                        <input name="lane" maxLength={80} className={inputClass} />
                    </Field>
                </div>
                <Field label="WhatsApp number for buyers" hint="Everyone can see this number on the shop page.">
                    <input name="whatsapp" type="tel" required key={owner} defaultValue={forOther ? owner : phone} className={inputClass} />
                </Field>
                {forOther && admin && (
                    <label className="flex items-start gap-3">
                        <input type="checkbox" name="visited" className="mt-1 size-5 accent-brand" />
                        <span>I am at the shop and checked these details. Put it live now.</span>
                    </label>
                )}
                {error && <Note tone="bad">{error}</Note>}
                <Button type="submit" disabled={busy} className="w-full text-lg sm:w-auto sm:px-8">
                    {busy ? "Saving…" : "Save and add products"}
                </Button>
            </form>
        </Card>
    );
}
