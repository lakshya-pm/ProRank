"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";
import { Button, Card, Field, inputClass, Note } from "@/components/ui";

export function AccountForms({ name, phone, email }: { name: string; phone: string | null; email: string | null }) {
    const router = useRouter();
    const [newName, setNewName] = useState(name);
    const [saved, setSaved] = useState(false);
    const [typed, setTyped] = useState("");
    const [error, setError] = useState("");
    return (
        <div className="space-y-5">
            <Card>
                <form
                    className="flex items-end gap-2"
                    onSubmit={async (e) => {
                        e.preventDefault();
                        const result = await api("/api/account", { method: "PATCH", body: { name: newName } });
                        setSaved(result.success);
                        if (result.success) router.refresh();
                    }}
                >
                    <Field label="Your name" className="flex-1">
                        <input value={newName} maxLength={80} autoComplete="name" onChange={(e) => { setNewName(e.target.value); setSaved(false); }} className={inputClass} />
                    </Field>
                    <Button type="submit" look="plain">
                        {saved ? "Saved" : "Save"}
                    </Button>
                </form>
            </Card>
            <Card className="space-y-5">
                <h2 className="text-lg font-bold">How you sign in</h2>
                <Contact kind="phone" label="Mobile number" current={phone} />
                <Contact kind="email" label="Email" current={email} />
            </Card>
            <Card>
                <h2 className="text-lg font-bold">Lost a phone?</h2>
                <p className="mb-3 text-body">This signs out every phone and computer, this one too.</p>
                <Button
                    look="plain"
                    onClick={async () => {
                        await api("/api/auth/logout", { body: { everywhere: true } });
                        location.href = "/login";
                    }}
                >
                    Sign out everywhere
                </Button>
            </Card>
            <Card>
                <h2 className="text-lg font-bold">Delete account</h2>
                <p className="mb-3 text-body">
                    Your shops, products, messages and connected accounts are deleted for good, and coins and plan time are lost. We keep payment records, because
                    tax law asks for them.
                </p>
                <form
                    className="flex items-end gap-2"
                    onSubmit={async (e) => {
                        e.preventDefault();
                        const result = await api("/api/account", { method: "DELETE", body: { confirm: typed } });
                        if (result.success) location.href = "/";
                        else setError(result.error);
                    }}
                >
                    <Field label="Type DELETE to confirm" className="flex-1">
                        <input value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" className={inputClass} />
                    </Field>
                    <Button type="submit" look="danger" disabled={typed !== "DELETE"}>
                        Delete
                    </Button>
                </form>
                {error && <Note tone="bad" className="mt-3">{error}</Note>}
            </Card>
        </div>
    );
}

function Contact({ kind, label, current }: { kind: "phone" | "email"; label: string; current: string | null }) {
    const router = useRouter();
    const [step, setStep] = useState<"show" | "enter" | "code">("show");
    const [value, setValue] = useState("");
    const [code, setCode] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    if (step === "show") {
        return (
            <div className="flex items-center justify-between gap-3">
                <span>
                    <span className="block text-body">{label}</span>
                    <b>{current || "Not added"}</b>
                </span>
                <Button look="quiet" onClick={() => setStep("enter")}>
                    {current ? "Change" : "Add"}
                </Button>
            </div>
        );
    }
    return (
        <form
            onSubmit={async (e) => {
                e.preventDefault();
                setBusy(true);
                setError("");
                const result = await api("/api/account/contact", { body: { [kind]: value, ...(step === "code" ? { code } : {}) } });
                setBusy(false);
                if (!result.success) return setError(result.error);
                if (step === "enter") return setStep("code");
                setStep("show");
                setValue("");
                setCode("");
                router.refresh();
            }}
        >
            <div className="flex items-end gap-2">
                {step === "enter" ? (
                    <Field label={`New ${label.toLowerCase()}`} className="flex-1">
                        <input required autoFocus type={kind === "phone" ? "tel" : "email"} value={value} onChange={(e) => setValue(e.target.value)} className={inputClass} />
                    </Field>
                ) : (
                    <Field label={`Code sent to ${value}`} className="flex-1">
                        <input required autoFocus inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value)} className={inputClass} />
                    </Field>
                )}
                <Button type="submit" disabled={busy}>
                    {step === "enter" ? "Send code" : "Confirm"}
                </Button>
                <Button look="quiet" onClick={() => { setStep("show"); setError(""); setCode(""); }}>
                    Cancel
                </Button>
            </div>
            {error && <Note tone="bad" className="mt-3">{error}</Note>}
        </form>
    );
}
