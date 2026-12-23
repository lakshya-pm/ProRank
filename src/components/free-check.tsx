"use client";

import { useState } from "react";
import { Check, X } from "lucide-react";
import { api } from "@/lib/client";
import { COUNTRIES } from "@/lib/countries";
import type { Rival } from "@/lib/ranking";
import { ListingList, type FoundListing } from "./listing-list";
import { RankLegend, RankMap } from "./rank-map";

/** Kept in the browser between the free check and signing up, so nobody types it twice. */
export const CHECKED = "prorank-checked";

interface Result {
    listing: { name: string; rating: number | null; reviews: number };
    score: number;
    checks: { id: string; title: string; done: boolean }[];
    scan: { cells: (number | null)[]; top3: number; average: number; radius: number; rivals: Rival[] };
}

const input = "w-full min-h-12 rounded-lg border border-[#4a5550] bg-night px-3 text-white placeholder:text-[#8b9791]";
const button = "inline-flex min-h-12 items-center justify-center rounded-full bg-mint px-6 font-bold text-night hover:bg-[#34d399] disabled:cursor-not-allowed disabled:opacity-55";

export function FreeCheck() {
    const [listings, setListings] = useState<FoundListing[] | null>(null);
    const [picked, setPicked] = useState<FoundListing | null>(null);
    const [term, setTerm] = useState("");
    const [where, setWhere] = useState({ area: "", country: "IN" });
    const [result, setResult] = useState<Result | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const call = async <T,>(path: string, body: unknown, done: (data: T) => void) => {
        setBusy(true);
        setError("");
        const data = await api<T>(path, { body });
        setBusy(false);
        if (data.success) done(data);
        else setError(data.error);
    };

    return (
        <div className="rounded-2xl border border-night-line bg-night-soft p-5 sm:p-6">
            {result && picked ? (
                <Report result={result} term={term} onSave={() => sessionStorage.setItem(CHECKED, JSON.stringify({ listing: picked, term, ...where }))} />
            ) : picked ? (
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        call<Result>("/api/audit/run", { ticket: picked.ticket, term }, setResult);
                    }}
                >
                    <h2 className="text-xl font-bold">{picked.name}</h2>
                    <p className="text-fog">{picked.address}</p>
                    <label className="mt-4 block">
                        <span className="mb-1 block font-semibold">What would a customer type to find you?</span>
                        <input required autoFocus minLength={3} maxLength={60} value={term} onChange={(e) => setTerm(e.target.value)} placeholder={picked.category?.toLowerCase() || "dentist near me"} className={input} />
                    </label>
                    <button type="submit" disabled={busy} className={`${button} mt-4 w-full`}>
                        {busy ? "Searching from 9 places…" : "Show where I rank"}
                    </button>
                    <button type="button" className="mt-2 min-h-11 w-full font-semibold text-fog hover:text-white" onClick={() => setPicked(null)}>
                        Choose another business
                    </button>
                </form>
            ) : (
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        const form = Object.fromEntries(new FormData(e.currentTarget)) as { name: string; area: string; country: string };
                        setWhere({ area: form.area, country: form.country });
                        call<{ listings: FoundListing[] }>("/api/audit/find", form, (d) => setListings(d.listings));
                    }}
                >
                    <h2 className="text-xl font-bold">See where you rank. Free.</h2>
                    <div className="mt-4 grid gap-3">
                        <label>
                            <span className="mb-1 block font-semibold">Business name</span>
                            <input name="name" required minLength={2} maxLength={80} autoComplete="organization" className={input} />
                        </label>
                        <div className="grid gap-3 sm:grid-cols-2">
                            <label>
                                <span className="mb-1 block font-semibold">Area and city</span>
                                <input name="area" required minLength={2} maxLength={80} placeholder="Andheri West, Mumbai" className={input} />
                            </label>
                            <label>
                                <span className="mb-1 block font-semibold">Country</span>
                                <select name="country" defaultValue="IN" className={input}>
                                    {Object.entries(COUNTRIES).map(([code, c]) => (
                                        <option key={code} value={code}>
                                            {c.name}
                                        </option>
                                    ))}
                                </select>
                            </label>
                        </div>
                    </div>
                    <button type="submit" disabled={busy} className={`${button} mt-4 w-full`}>
                        {busy ? "Looking on Google Maps…" : "Find my business"}
                    </button>
                    {listings && (
                        <div className="mt-4 border-t border-night-line pt-3">
                            <ListingList
                                dark
                                listings={listings}
                                action={(l) => (
                                    <button type="button" className="min-h-11 rounded-full border border-fog px-4 font-semibold hover:bg-white hover:text-night" onClick={() => setPicked(l)}>
                                        This is mine
                                    </button>
                                )}
                            />
                        </div>
                    )}
                </form>
            )}
            {error && (
                <p role="alert" className="mt-3 rounded-lg bg-[#3a1715] px-4 py-3 text-[#ffb4ab]">
                    {error}
                </p>
            )}
        </div>
    );
}

function Report({ result, term, onSave }: { result: Result; term: string; onSave: () => void }) {
    const { listing, scan, score, checks } = result;
    const missing = checks.filter((c) => !c.done);
    const above = scan.rivals.filter((r) => r.above > 0).slice(0, 3);
    return (
        <div>
            <h2 className="text-xl font-bold">{listing.name}</h2>
            <p className="text-fog">
                Searching “{term}” from 9 places around you: top 3 at <b className="text-white">{scan.top3} of 9</b>.
            </p>
            <div className="mt-4 space-y-2">
                <RankMap dark cells={scan.cells} radius={scan.radius} />
                <RankLegend dark />
            </div>
            {above.length > 0 && (
                <>
                    <h3 className="mt-5 font-bold">Often above you</h3>
                    <ul className="mt-1 divide-y divide-night-line">
                        {above.map((r) => (
                            <li key={r.placeId} className="flex justify-between gap-3 py-2">
                                <span>{r.name}</span>
                                <span className="shrink-0 text-fog">
                                    {r.rating ?? "–"} stars, {r.reviews} reviews
                                </span>
                            </li>
                        ))}
                    </ul>
                </>
            )}
            <h3 className="mt-5 font-bold">Your Google listing: {score} of 100</h3>
            <ul className="mt-1 space-y-1.5">
                {[...missing, ...checks.filter((c) => c.done)].map((c) => (
                    <li key={c.id} className="flex gap-2">
                        {c.done ? <Check className="mt-0.5 size-5 shrink-0 text-mint" aria-label="Done" /> : <X className="mt-0.5 size-5 shrink-0 text-[#ff8a80]" aria-label="Missing" />}
                        <span className={c.done ? "text-fog" : ""}>{c.title}</span>
                    </li>
                ))}
            </ul>
            <a href="/login" onClick={onSave} className={`${button} mt-5 w-full`}>
                Save this and track it, free
            </a>
        </div>
    );
}
