"use client";

import { useState } from "react";
import { Send } from "lucide-react";
import { api } from "@/lib/client";
import { cn } from "@/lib/utils";
import { Button, Card, inputClass } from "@/components/ui";

interface Line {
    id: string;
    role: string;
    content: string;
}

export function Chat({ shopId, history }: { shopId: string; history: Line[] }) {
    const [lines, setLines] = useState(history);
    const [text, setText] = useState("");
    const [busy, setBusy] = useState(false);

    const ask = async (message: string) => {
        if (!message.trim() || busy) return;
        setLines((l) => [...l, { id: `q${l.length}`, role: "user", content: message }]);
        setText("");
        setBusy(true);
        const result = await api<{ reply: string }>(`/api/shops/${shopId}/chat`, { body: { message } });
        setBusy(false);
        setLines((l) => [...l, { id: `a${l.length}`, role: result.success ? "assistant" : "error", content: result.success ? result.reply : result.error }]);
    };

    return (
        <Card>
            <h2 className="text-lg font-bold">Ask ProRank</h2>
            <div className="mt-3 space-y-2" role="log" aria-live="polite">
                {lines.map((l) => (
                    <p
                        key={l.id}
                        className={cn(
                            "w-fit max-w-[88%] whitespace-pre-line break-words rounded-lg px-4 py-2",
                            l.role === "user" ? "ml-auto bg-brand text-white" : l.role === "error" ? "bg-bad-soft text-bad" : "bg-ground",
                        )}
                    >
                        {l.content}
                    </p>
                ))}
                {busy && <p className="text-quiet">Thinking…</p>}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
                {["How many people saw my shop?", "What should I do next?", "Show my new messages"].map((q) => (
                    <button key={q} type="button" onClick={() => ask(q)} className="rounded-full border border-line px-3 py-1.5 text-[15px] hover:border-brand">
                        {q}
                    </button>
                ))}
            </div>
            <form
                className="mt-3 flex gap-2"
                onSubmit={(e) => {
                    e.preventDefault();
                    ask(text);
                }}
            >
                <input value={text} onChange={(e) => setText(e.target.value)} maxLength={500} aria-label="Your question" placeholder="Write a post about…" className={inputClass} />
                <Button type="submit" disabled={busy} aria-label="Send">
                    <Send className="size-5" aria-hidden />
                </Button>
            </form>
        </Card>
    );
}
