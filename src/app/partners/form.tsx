"use client";

import { useState } from "react";
import { api } from "@/lib/client";
import { Button, Card, Field, inputClass, Note } from "@/components/ui";

export function PartnerForm() {
    const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
    const [error, setError] = useState("");
    if (state === "sent") return <Note className="self-start">Thank you. We have your details and will call you.</Note>;
    return (
        <Card className="text-ink">
            <form
                className="space-y-4"
                onSubmit={async (e) => {
                    e.preventDefault();
                    const body = Object.fromEntries(new FormData(e.currentTarget));
                    setState("sending");
                    setError("");
                    const result = await api("/api/partners", { body });
                    setState(result.success ? "sent" : "idle");
                    if (!result.success) setError(result.error);
                }}
            >
                <Field label="Your name">
                    <input name="name" required autoComplete="name" className={inputClass} />
                </Field>
                <Field label="Mobile number">
                    <input name="phone" required type="tel" autoComplete="tel" className={inputClass} />
                </Field>
                <Field label="City or area">
                    <input name="city" required className={inputClass} />
                </Field>
                <Field label="Email (optional)">
                    <input name="email" type="email" autoComplete="email" className={inputClass} />
                </Field>
                <Field label="How do you know the businesses there? (optional)">
                    <textarea name="about" rows={3} maxLength={1000} className={inputClass} />
                </Field>
                <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
                {error && <Note tone="bad">{error}</Note>}
                <Button type="submit" disabled={state === "sending"} className="w-full">
                    {state === "sending" ? "Sending…" : "Send"}
                </Button>
            </form>
        </Card>
    );
}
