"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Hours } from "@/lib/categories";
import { api } from "@/lib/client";
import { COIN_COSTS } from "@/lib/plans";
import { HoursInput } from "@/components/hours-input";
import { Button, Card, Field, inputClass, Note } from "@/components/ui";

interface Profile {
    description: string;
    phone: string;
    website: string;
    hours: Hours;
}

export function ProfileForm({ shopId, profile, ai }: { shopId: string; profile: Profile; ai: boolean }) {
    const router = useRouter();
    const [form, setForm] = useState(profile);
    const [saved, setSaved] = useState(profile);
    const [busy, setBusy] = useState<"" | "save" | "write">("");
    const [message, setMessage] = useState<{ tone: "info" | "bad"; text: string } | null>(null);
    const set = (change: Partial<Profile>) => setForm((f) => ({ ...f, ...change }));

    // Only what the owner touched is sent, so nothing else on the profile can change.
    const changed = Object.fromEntries(
        (Object.keys(form) as (keyof Profile)[]).filter((k) => JSON.stringify(form[k]) !== JSON.stringify(saved[k])).map((k) => [k, form[k]]),
    );

    return (
        <Card>
            <form
                className="space-y-5"
                onSubmit={async (e) => {
                    e.preventDefault();
                    setBusy("save");
                    setMessage(null);
                    const result = await api(`/api/shops/${shopId}/profile`, { method: "PATCH", body: changed });
                    setBusy("");
                    if (!result.success) return setMessage({ tone: "bad", text: result.error });
                    setSaved(form);
                    setMessage({ tone: "info", text: "Sent to Google. It may check the change before it shows on Maps." });
                    router.refresh();
                }}
            >
                <h2 className="text-lg font-bold">Edit your profile</h2>
                <Field label="Description" hint={`${form.description.length} of 750 characters. Google does not allow links or offers here.`}>
                    <textarea rows={5} maxLength={750} value={form.description} onChange={(e) => set({ description: e.target.value })} className={inputClass} />
                </Field>
                {ai && (
                    <Button
                        look="plain"
                        disabled={!!busy}
                        onClick={async () => {
                            setBusy("write");
                            setMessage(null);
                            const result = await api<{ description: string }>(`/api/shops/${shopId}/write`, { body: { what: "description" } });
                            setBusy("");
                            if (result.success) set({ description: result.description });
                            else setMessage({ tone: "bad", text: result.error });
                        }}
                    >
                        {busy === "write" ? "Writing…" : `Write it for me (${COIN_COSTS.CAPTION} coins)`}
                    </Button>
                )}
                <div className="grid gap-5 sm:grid-cols-2">
                    <Field label="Phone">
                        <input type="tel" value={form.phone} onChange={(e) => set({ phone: e.target.value })} className={inputClass} />
                    </Field>
                    <Field label="Website">
                        <input value={form.website} onChange={(e) => set({ website: e.target.value })} className={inputClass} />
                    </Field>
                </div>
                <HoursInput value={form.hours} onChange={(hours) => set({ hours })} />
                {message && <Note tone={message.tone}>{message.text}</Note>}
                <Button type="submit" disabled={!!busy || Object.keys(changed).length === 0}>
                    {busy === "save" ? "Sending…" : "Save to Google"}
                </Button>
            </form>
        </Card>
    );
}
