"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RADII } from "@/lib/categories";
import { api } from "@/lib/client";
import { COIN_COSTS } from "@/lib/plans";
import { metres } from "@/components/rank-map";
import { Button, Card, Field, inputClass, Note } from "@/components/ui";

export function AddTerm({ shopId, first, ai, left }: { shopId: string; first: boolean; ai: boolean; left: number }) {
    const router = useRouter();
    const [text, setText] = useState("");
    const [ideas, setIdeas] = useState<string[]>([]);
    const [busy, setBusy] = useState<"" | "add" | "ideas">("");
    const [error, setError] = useState("");

    const add = async (term: string) => {
        setBusy("add");
        setError("");
        const result = await api(`/api/shops/${shopId}/terms`, { body: { text: term } });
        setBusy("");
        if (!result.success) return setError(result.error);
        setText("");
        setIdeas((list) => list.filter((t) => t !== term));
        router.push(`/dashboard/ranking?q=${encodeURIComponent(term.trim().toLowerCase().replace(/\s+/g, " "))}`);
        router.refresh();
    };
    const suggest = async () => {
        setBusy("ideas");
        setError("");
        const result = await api<{ terms: string[] }>(`/api/shops/${shopId}/write`, { body: { what: "terms" } });
        setBusy("");
        if (result.success) setIdeas(result.terms);
        else setError(result.error);
    };

    return (
        <Card>
            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    add(text);
                }}
            >
                <Field label={first ? "What do customers type to find a business like yours?" : "Track another search"} hint={left > 1 ? `You can add ${left} more.` : undefined}>
                    <span className="flex gap-2">
                        <input required minLength={3} maxLength={60} value={text} onChange={(e) => setText(e.target.value)} placeholder="dentist near me" className={inputClass} />
                        <Button type="submit" disabled={!!busy}>
                            {busy === "add" ? "Adding…" : "Add"}
                        </Button>
                    </span>
                </Field>
            </form>
            {ideas.length > 0 && (
                <ul className="mt-3 flex flex-wrap gap-2" aria-label="Ideas">
                    {ideas.map((t) => (
                        <li key={t}>
                            <button type="button" disabled={!!busy} onClick={() => add(t)} className="rounded-full border border-line px-3 py-1.5 hover:border-brand">
                                + {t}
                            </button>
                        </li>
                    ))}
                </ul>
            )}
            {ai && (
                <Button look="quiet" className="mt-2" disabled={!!busy} onClick={suggest}>
                    {busy === "ideas" ? "Thinking…" : `Suggest some (${COIN_COSTS.REPLY} coins)`}
                </Button>
            )}
            {error && (
                <Note tone="bad" className="mt-3">
                    {error}
                </Note>
            )}
        </Card>
    );
}

export function Reach({ shopId, radius }: { shopId: string; radius: number }) {
    const router = useRouter();
    const [error, setError] = useState("");
    return (
        <Card>
            <Field label="How far around your business should we check?" hint="In a busy market, 500 m is enough. For a clinic or a service that travels, try 2 to 5 km. It counts from the next check.">
                <select
                    defaultValue={radius}
                    onChange={async (e) => {
                        const result = await api(`/api/shops/${shopId}`, { method: "PATCH", body: { rankRadius: Number(e.target.value) } });
                        setError(result.success ? "" : result.error);
                        if (result.success) router.refresh();
                    }}
                    className={`${inputClass} max-w-xs`}
                >
                    {RADII.map((r) => (
                        <option key={r} value={r}>
                            {metres(r)} to each side
                        </option>
                    ))}
                </select>
            </Field>
            {error && <Note tone="bad">{error}</Note>}
        </Card>
    );
}
