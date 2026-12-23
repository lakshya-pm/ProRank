"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { Button, Card, Field, inputClass, Note } from "@/components/ui";

export function LoginForm() {
    const [by, setBy] = useState<"phone" | "email">("phone");
    const [value, setValue] = useState("");
    const [code, setCode] = useState("");
    const [step, setStep] = useState<"who" | "code">("who");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [wait, setWait] = useState(0);

    useEffect(() => {
        if (wait <= 0) return;
        const timer = setTimeout(() => setWait(wait - 1), 1000);
        return () => clearTimeout(timer);
    }, [wait]);

    const send = async () => {
        setBusy(true);
        setError("");
        const result = await api("/api/auth/send-code", { body: { [by]: value } });
        setBusy(false);
        if (!result.success) return setError(result.error);
        setCode("");
        setStep("code");
        setWait(30);
    };

    const verify = async (entered: string) => {
        setBusy(true);
        setError("");
        const result = await api("/api/auth/verify", { body: { [by]: value, code: entered } });
        if (result.success) {
            location.href = "/dashboard";
            return;
        }
        setBusy(false);
        setCode("");
        setError(result.error);
    };

    return (
        <Card className="p-6">
            {step === "who" ? (
                <form
                    className="space-y-4"
                    onSubmit={(e) => {
                        e.preventDefault();
                        send();
                    }}
                >
                    <div>
                        <h1 className="text-2xl font-bold">Sign in or start free</h1>
                        <p className="text-body">We send you a code. There is no password. Outside India, use your email.</p>
                    </div>
                    <Field label={by === "phone" ? "Mobile number" : "Email address"} key={by}>
                        <input
                            autoFocus
                            required
                            type={by === "phone" ? "tel" : "email"}
                            autoComplete={by === "phone" ? "tel-national" : "email"}
                            value={value}
                            onChange={(e) => setValue(e.target.value)}
                            className={`${inputClass} text-lg`}
                        />
                    </Field>
                    {error && <Note tone="bad">{error}</Note>}
                    <Button type="submit" disabled={busy} className="w-full text-lg">
                        {busy ? "Sending…" : "Send code"}
                    </Button>
                    <Button
                        look="quiet"
                        className="w-full"
                        onClick={() => {
                            setBy(by === "phone" ? "email" : "phone");
                            setValue("");
                            setError("");
                        }}
                    >
                        Use {by === "phone" ? "email" : "mobile number"} instead
                    </Button>
                </form>
            ) : (
                <form
                    className="space-y-4"
                    onSubmit={(e) => {
                        e.preventDefault();
                        verify(code);
                    }}
                >
                    <div>
                        <h1 className="text-2xl font-bold">Enter the code</h1>
                        <p className="break-words text-body">Sent to {value}</p>
                    </div>
                    <Field label="6-digit code">
                        <input
                            autoFocus
                            required
                            inputMode="numeric"
                            autoComplete="one-time-code"
                            maxLength={6}
                            value={code}
                            disabled={busy}
                            onChange={(e) => {
                                const digits = e.target.value.replace(/\D/g, "");
                                setCode(digits);
                                if (digits.length === 6) verify(digits);
                            }}
                            className={`${inputClass} text-center text-2xl tracking-[0.4em]`}
                        />
                    </Field>
                    {error && <Note tone="bad">{error}</Note>}
                    <Button type="submit" disabled={busy || code.length !== 6} className="w-full text-lg">
                        {busy ? "Checking…" : "Sign in"}
                    </Button>
                    <div className="flex justify-between">
                        <Button look="quiet" onClick={() => { setStep("who"); setError(""); }}>
                            Change {by === "phone" ? "number" : "email"}
                        </Button>
                        <Button look="quiet" disabled={wait > 0 || busy} onClick={send}>
                            {wait > 0 ? `Send again in ${wait}s` : "Send again"}
                        </Button>
                    </div>
                </form>
            )}
        </Card>
    );
}
