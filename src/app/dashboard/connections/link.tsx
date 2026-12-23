"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";
import { Action } from "@/components/action";
import { ListingList, type FoundListing } from "@/components/listing-list";
import { Button, Field, inputClass, Note } from "@/components/ui";

export function FindOnGoogle({ shopId, name }: { shopId: string; name: string }) {
    const [q, setQ] = useState(name);
    const [listings, setListings] = useState<FoundListing[] | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    return (
        <form
            className="mt-4"
            onSubmit={async (e) => {
                e.preventDefault();
                setBusy(true);
                setError("");
                const result = await api<{ listings: FoundListing[] }>(`/api/shops/${shopId}/google?q=${encodeURIComponent(q)}`, { method: "GET" });
                setBusy(false);
                if (result.success) setListings(result.listings);
                else setError(result.error);
            }}
        >
            <div className="flex items-end gap-2">
                <Field label="Find your business on Google Maps" className="flex-1">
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
            {listings && (
                <div className="mt-3">
                    <ListingList
                        listings={listings}
                        action={(l) => (
                            <Action path={`/api/shops/${shopId}/google`} body={{ ticket: l.ticket }}>
                                This is mine
                            </Action>
                        )}
                    />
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
                <Field label="Your Google review link, if the QR opens the wrong page" className="flex-1">
                    <input required value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://g.page/r/…" className={inputClass} />
                </Field>
                <Button type="submit" look="plain" disabled={busy}>
                    Save
                </Button>
            </div>
            <p className="mt-1 text-sm text-quiet">In your Google Business Profile, press “Ask for reviews” and copy the link.</p>
            {error && (
                <Note tone="bad" className="mt-3">
                    {error}
                </Note>
            )}
        </form>
    );
}
