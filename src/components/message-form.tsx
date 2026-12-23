"use client";

import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Button, Field, inputClass, Note } from "./ui";
import { api } from "@/lib/client";

/** A private note to the shop. The same form for everyone, whatever they want to say. */
export function MessageForm({ shop, kind, starter = "" }: { shop: string; kind: "FEEDBACK" | "ENQUIRY"; starter?: string }) {
    const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
    const [error, setError] = useState("");

    if (state === "sent") {
        return (
            <Note className="flex items-center gap-2">
                <CheckCircle2 className="size-5 shrink-0" aria-hidden /> Sent. Only the shop can read it.
            </Note>
        );
    }
    return (
        <form
            className="space-y-4"
            onSubmit={async (e) => {
                e.preventDefault();
                const form = Object.fromEntries(new FormData(e.currentTarget));
                setState("sending");
                setError("");
                const result = await api("/api/messages", { body: { ...form, shop, kind } });
                setState(result.success ? "sent" : "idle");
                if (!result.success) setError(result.error);
            }}
        >
            <Field label={kind === "ENQUIRY" ? "What do you need?" : "Your message"}>
                <textarea
                    name="message"
                    required
                    minLength={3}
                    maxLength={1000}
                    rows={3}
                    defaultValue={starter}
                    placeholder={kind === "ENQUIRY" ? "For example: 10 kg almonds for a wedding, by Friday" : ""}
                    className={inputClass}
                />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
                <Field label={kind === "ENQUIRY" ? "Your name" : "Your name (optional)"}>
                    <input name="name" autoComplete="name" maxLength={60} required={kind === "ENQUIRY"} className={inputClass} />
                </Field>
                <Field label={kind === "ENQUIRY" ? "Mobile number" : "Mobile (optional)"}>
                    <input name="phone" type="tel" inputMode="tel" autoComplete="tel" required={kind === "ENQUIRY"} className={inputClass} />
                </Field>
            </div>
            <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
            {error && <Note tone="bad">{error}</Note>}
            <Button type="submit" look="plain" disabled={state === "sending"} className="w-full sm:w-auto">
                {state === "sending" ? "Sending…" : "Send to the shop"}
            </Button>
        </form>
    );
}
