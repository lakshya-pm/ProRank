"use client";

import Link from "next/link";
import { useState } from "react";
import type { Comparison, Place } from "@/lib/places";
import { api } from "@/lib/client";
import { cn } from "@/lib/utils";
import { Button, Card, Note } from "@/components/ui";

export function Nearby({ shopId, linked }: { shopId: string; linked: boolean }) {
    const [data, setData] = useState<(Comparison & { query: string }) | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const rows: Place[] = data ? [...(data.you ? [data.you] : []), ...data.others].sort((a, b) => b.reviews - a.reviews) : [];

    return (
        <div className="space-y-5">
            {!linked && (
                <Note tone="warn">
                    <Link href="/dashboard/google" className="underline">
                        Link your Google listing
                    </Link>{" "}
                    first, so your shop is in the comparison.
                </Note>
            )}
            <Button
                disabled={busy}
                onClick={async () => {
                    setBusy(true);
                    setError("");
                    const result = await api<Comparison & { query: string }>(`/api/shops/${shopId}/nearby`);
                    setBusy(false);
                    if (result.success) setData(result);
                    else setError(result.error);
                }}
            >
                {busy ? "Looking on Google Maps…" : data ? "Check again (10 coins)" : "Compare now (10 coins)"}
            </Button>
            {error && <Note tone="bad">{error}</Note>}
            {data && (
                <>
                    {data.notes.length > 0 && (
                        <Card>
                            <h2 className="text-lg font-bold">What this tells you</h2>
                            <ul className="mt-2 list-disc space-y-1 pl-5">
                                {data.notes.map((n) => (
                                    <li key={n}>{n}</li>
                                ))}
                            </ul>
                        </Card>
                    )}
                    <Card className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead className="border-b border-line text-body">
                                <tr>
                                    <th className="py-2 pr-3 font-medium">Shop</th>
                                    <th className="py-2 pr-3 text-right font-medium">Rating</th>
                                    <th className="py-2 text-right font-medium">Reviews</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-line">
                                {rows.map((p) => (
                                    <tr key={p.id} className={cn(p.id === data.you?.id && "bg-brand-soft font-bold")}>
                                        <td className="py-2 pr-3">
                                            {p.mapsUrl ? (
                                                <a href={p.mapsUrl} target="_blank" rel="noopener" className="hover:underline">
                                                    {p.name}
                                                </a>
                                            ) : (
                                                p.name
                                            )}
                                            {p.id === data.you?.id && " (you)"}
                                        </td>
                                        <td className="py-2 pr-3 text-right tabular-nums">{p.rating ?? "None"}</td>
                                        <td className="py-2 text-right tabular-nums">{p.reviews.toLocaleString("en-IN")}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        <p className="mt-3 text-[15px] text-quiet">
                            From Google Maps just now, searching “{data.query}”. Results change with place and time.
                        </p>
                    </Card>
                </>
            )}
        </div>
    );
}
