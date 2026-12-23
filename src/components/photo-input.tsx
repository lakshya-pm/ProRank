"use client";

import Image from "next/image";
import { useState } from "react";
import { Camera } from "lucide-react";
import { api } from "@/lib/client";
import { Button } from "./ui";

export function PhotoInput({ value, onChange, label = "Add photo" }: { value: string | null; onChange: (url: string | null) => void; label?: string }) {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    return (
        <div>
            <div className="flex items-center gap-3">
                {value && <Image src={value} alt="" width={80} height={80} unoptimized className="size-20 rounded-md object-cover" />}
                <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-line bg-paper px-4 py-2 font-semibold focus-within:outline-3 focus-within:outline-[#d97706] hover:bg-ground">
                    <Camera className="size-5" aria-hidden />
                    {busy ? "Uploading…" : value ? "Change photo" : label}
                    <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        disabled={busy}
                        onChange={async (e) => {
                            const file = e.target.files?.[0];
                            e.target.value = "";
                            if (!file) return;
                            setBusy(true);
                            setError("");
                            const form = new FormData();
                            form.set("file", file);
                            const result = await api<{ url: string }>("/api/photos", { body: form });
                            setBusy(false);
                            if (result.success) onChange(result.url);
                            else setError(result.error);
                        }}
                    />
                </label>
                {value && (
                    <Button look="quiet" onClick={() => onChange(null)}>
                        Remove
                    </Button>
                )}
            </div>
            {error && (
                <p role="alert" className="mt-1 text-bad">
                    {error}
                </p>
            )}
        </div>
    );
}
