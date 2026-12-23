"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Place } from "@/lib/places";
import { api } from "@/lib/client";
import { Action } from "@/components/action";
import { Button, Field, inputClass, Note } from "@/components/ui";

export function FindOnGoogle({ shopId, name }: { shopId: string; name: string }) {
    const [q, setQ] = useState(name);
    const [places, setPlaces] = useState<Place[] | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    return (
        <form
            className="mt-4"
            onSubmit={async (e) => {
                e.preventDefault();
                setBusy(true);
                setError("");
                const result = await api<{ places: Place[] }>(`/api/shops/${shopId}/google?q=${encodeURIComponent(q)}`, { method: "GET" });
                setBusy(false);
                if (result.success) setPlaces(result.places);
                else setError(result.error);
            }}
        >
            <div className="flex items-end gap-2">
                <Field label="Find your shop on Google Maps" className="flex-1">
                    <input required value={q} onChange={(e) => setQ(e.target.value)} className={inputClass} />
                </Field>
                <Button type="submit" look="plain" disabled={busy}>
                    {busy ? "Looking…" : "Find"}
                </Button>
            </div>
            {error && (
                <Note tone="bad" className="mt-3">
                    {error}
                </Note>
            )}
            {places && (
                <div className="mt-3">
                    {places.length === 0 && <p>Google Maps found nothing with that name. Try the name on your board, or paste a link below.</p>}
                    <ul className="divide-y divide-line">
                        {places.map((p) => (
                            <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                                <span className="min-w-0 flex-1">
                                    <b className="block">{p.name}</b>
                                    <span className="block text-body">{p.address}</span>
                                    <span className="text-body">{p.rating === null ? "No reviews yet" : `${p.rating} stars, ${p.reviews} reviews`}</span>
                                </span>
                                <Action path={`/api/shops/${shopId}/google`} body={{ placeId: p.id }}>
                                    This is my shop
                                </Action>
                            </li>
                        ))}
                    </ul>
                    {places.length > 0 && <p className="pt-1 text-[15px] text-quiet">Results from Google Maps</p>}
                </div>
            )}
        </form>
    );
}

export function PasteLink({ shopId }: { shopId: string }) {
    const router = useRouter();
    const [link, setLink] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    return (
        <form
            className="mt-4"
            onSubmit={async (e) => {
                e.preventDefault();
                setBusy(true);
                setError("");
                const result = await api(`/api/shops/${shopId}/google`, { body: { link } });
                setBusy(false);
                if (!result.success) return setError(result.error);
                setLink("");
                router.refresh();
            }}
        >
            <div className="flex items-end gap-2">
                <Field label="Or paste your Google review link" className="flex-1">
                    <input required value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://g.page/r/…" className={inputClass} />
                </Field>
                <Button type="submit" look="plain" disabled={busy}>
                    Save
                </Button>
            </div>
            <p className="mt-1 text-[15px] text-quiet">Open your shop in the Google Maps app, press “Get more reviews” or “Ask for reviews”, and copy the link.</p>
            {error && (
                <Note tone="bad" className="mt-3">
                    {error}
                </Note>
            )}
        </form>
    );
}
