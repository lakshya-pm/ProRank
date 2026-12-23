"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Send } from "lucide-react";
import type { Answer } from "@/lib/agent";
import { api } from "@/lib/client";
import { cn } from "@/lib/utils";
import { Button, Card, Field, inputClass, Note } from "@/components/ui";

export function MarkRead({ id }: { id: string }) {
    const done = useRef(false);
    useEffect(() => {
        if (done.current) return;
        done.current = true;
        api(`/api/conversations/${id}`, { body: { action: "read" } });
    }, [id]);
    return null;
}

export function Reply({ id }: { id: string }) {
    const router = useRouter();
    const [text, setText] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    return (
        <form
            onSubmit={async (e) => {
                e.preventDefault();
                setBusy(true);
                setError("");
                const result = await api(`/api/conversations/${id}`, { body: { action: "reply", text } });
                setBusy(false);
                if (!result.success) setError(result.error);
                else setText("");
                router.refresh();
            }}
        >
            <Field label="Reply on WhatsApp" hint="When you reply, the assistant stops answering this chat until you give it back.">
                <textarea required rows={3} maxLength={3000} value={text} onChange={(e) => setText(e.target.value)} className={inputClass} />
            </Field>
            {error && (
                <Note tone="bad" className="mt-3">
                    {error}
                </Note>
            )}
            <Button type="submit" disabled={busy} className="mt-3">
                {busy ? "Sending…" : "Send"}
            </Button>
        </form>
    );
}

interface Line {
    from: "CUSTOMER" | "AI";
    text: string;
    note?: string;
}

/** Lets the owner play the customer before any real customer does. */
export function Practice({ shopId, ai, products }: { shopId: string; ai: boolean; products: number }) {
    const [lines, setLines] = useState<Line[]>([]);
    const [text, setText] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const ask = async (message: string) => {
        setBusy(true);
        setError("");
        const history = lines.slice(-10).map(({ from, text }) => ({ from, text }));
        setLines((l) => [...l, { from: "CUSTOMER", text: message }]);
        setText("");
        const result = await api<{ answer: Answer }>(`/api/shops/${shopId}/agent`, { body: { message, history } });
        setBusy(false);
        if (!result.success) return setError(result.error);
        const { reply, handoff, reason, isLead, photos } = result.answer;
        const note = [
            photos.length > 0 && `Sends ${photos.length === 1 ? "a photo" : `${photos.length} photos`}: ${photos.map((p) => p.name).join(", ")}`,
            isLead && "Marked as: wants to buy",
            handoff && `Handed to you: ${reason}`,
        ].filter(Boolean);
        setLines((l) => [...l, { from: "AI", text: reply, note: note.join(". ") }]);
    };

    return (
        <Card>
            <h2 className="text-lg font-bold">Try your assistant</h2>
            <p className="text-body">Write as if you were a customer. Nothing is sent on WhatsApp.</p>
            {!ai && (
                <Note tone="warn" className="mt-3">
                    AI is not switched on yet.
                </Note>
            )}
            {products === 0 && (
                <Note tone="warn" className="mt-3">
                    It has no products or prices to answer from.{" "}
                    <Link href="/dashboard/catalogue" className="underline">
                        Fill your catalogue
                    </Link>
                </Note>
            )}
            <div className="mt-3 space-y-2" role="log" aria-live="polite">
                {lines.map((l, i) => (
                    <div key={i} className={cn("w-fit max-w-[88%] rounded-xl px-4 py-2", l.from === "CUSTOMER" ? "ml-auto bg-brand text-white" : "bg-ground")}>
                        <p className="whitespace-pre-line break-words">{l.text}</p>
                        {l.note && <p className="mt-1 text-sm font-semibold text-warn">{l.note}</p>}
                    </div>
                ))}
                {busy && <p className="text-quiet">Writing…</p>}
            </div>
            {error && (
                <Note tone="bad" className="mt-3">
                    {error}
                </Note>
            )}
            <form
                className="mt-3 flex gap-2"
                onSubmit={(e) => {
                    e.preventDefault();
                    if (text.trim() && !busy) ask(text.trim());
                }}
            >
                <input value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} disabled={!ai} aria-label="Message as a customer" placeholder="Aap kab tak khule ho?" className={inputClass} />
                <Button type="submit" disabled={busy || !ai} aria-label="Send">
                    <Send className="size-5" aria-hidden />
                </Button>
            </form>
        </Card>
    );
}

export function AgentNotes({ shopId, on, notes }: { shopId: string; on: boolean; notes: string }) {
    const router = useRouter();
    const [form, setForm] = useState({ agentOn: on, agentNotes: notes });
    const [state, setState] = useState<"idle" | "saving" | "saved">("idle");
    const [error, setError] = useState("");
    const set = (change: Partial<typeof form>) => {
        setForm({ ...form, ...change });
        setState("idle");
    };
    return (
        <Card>
            <form
                className="space-y-4"
                onSubmit={async (e) => {
                    e.preventDefault();
                    setState("saving");
                    setError("");
                    const result = await api(`/api/shops/${shopId}`, { method: "PATCH", body: form });
                    setState(result.success ? "saved" : "idle");
                    if (result.success) router.refresh();
                    else setError(result.error);
                }}
            >
                <h2 className="text-lg font-bold">What the assistant knows</h2>
                <Field
                    label="Things customers ask about"
                    hint="Delivery, returns, payment, parking, how to book. It already knows your catalogue, address and hours, and it tells customers it will check with you when the answer is not written here."
                >
                    <textarea
                        rows={6}
                        maxLength={3000}
                        value={form.agentNotes}
                        onChange={(e) => set({ agentNotes: e.target.value })}
                        placeholder={"Home delivery within 5 km, free above ₹1,000.\nWe take UPI, cards and cash.\nExchange within 7 days with the bill."}
                        className={inputClass}
                    />
                </Field>
                <label className="flex items-start gap-3">
                    <input type="checkbox" checked={form.agentOn} onChange={(e) => set({ agentOn: e.target.checked })} className="mt-1 size-5 accent-brand" />
                    <span>
                        <span className="block font-semibold">Let the assistant answer customers</span>
                        <span className="block text-body">When this is off, chats still arrive here and wait for you.</span>
                    </span>
                </label>
                {error && <Note tone="bad">{error}</Note>}
                <Button type="submit" disabled={state === "saving"}>
                    {state === "saving" ? "Saving…" : state === "saved" ? "Saved" : "Save"}
                </Button>
            </form>
        </Card>
    );
}
