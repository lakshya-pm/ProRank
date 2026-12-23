"use client";

import { useState, useSyncExternalStore } from "react";
import { api } from "@/lib/client";
import { COUNTRIES } from "@/lib/countries";
import { CHECKED } from "@/components/free-check";
import { ListingList, type FoundListing } from "@/components/listing-list";
import { Button, Card, Field, inputClass, Note } from "@/components/ui";
import { chooseShop } from "../shell";

/** What the visitor already picked in the free check on the home page. */
const useChecked = (): { listing: FoundListing; term: string; area: string; country: string } | null => {
    const saved = useSyncExternalStore(
        () => () => {},
        () => sessionStorage.getItem(CHECKED),
        () => null,
    );
    return saved ? JSON.parse(saved) : null;
};

export function NewBusiness({ forOther, lookup }: { forOther: boolean; lookup: boolean }) {
    const checked = useChecked();
    const [picked, setPicked] = useState<FoundListing | "none" | null>(null);
    const [where, setWhere] = useState({ name: "", city: "", country: "IN" });
    const [found, setFound] = useState<FoundListing[] | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const chosen = picked ?? (forOther ? null : checked?.listing) ?? (lookup ? null : "none");
    const listing = chosen === "none" ? null : chosen;
    const fromCheck = !!listing && listing === checked?.listing;
    // "Andheri West, Mumbai" is in Mumbai.
    const city = (fromCheck ? checked.area : where.city).split(",").pop()!.trim();

    if (!chosen) {
        return (
            <Card>
                <form
                    className="space-y-4"
                    onSubmit={async (e) => {
                        e.preventDefault();
                        setBusy(true);
                        setError("");
                        const result = await api<{ listings: FoundListing[] }>("/api/audit/find", { body: { name: where.name, area: where.city, country: where.country } });
                        setBusy(false);
                        if (result.success) setFound(result.listings);
                        else setError(result.error);
                    }}
                >
                    <Field label="Business name">
                        <input required minLength={2} maxLength={80} value={where.name} onChange={(e) => setWhere({ ...where, name: e.target.value })} className={inputClass} />
                    </Field>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Area and city">
                            <input required minLength={2} maxLength={60} value={where.city} onChange={(e) => setWhere({ ...where, city: e.target.value })} className={inputClass} />
                        </Field>
                        <Field label="Country">
                            <CountrySelect value={where.country} onChange={(country) => setWhere({ ...where, country })} />
                        </Field>
                    </div>
                    {error && <Note tone="bad">{error}</Note>}
                    <Button type="submit" disabled={busy}>
                        {busy ? "Looking on Google Maps…" : "Find it"}
                    </Button>
                </form>
                {found && (
                    <div className="mt-5 border-t border-line pt-3">
                        <ListingList listings={found} action={(l) => <Button onClick={() => setPicked(l)}>{forOther ? "This one" : "This is mine"}</Button>} />
                    </div>
                )}
                <Button look="quiet" className="mt-3" onClick={() => setPicked("none")}>
                    It is not on Google Maps yet
                </Button>
            </Card>
        );
    }

    return (
        <Card>
            {listing && (
                <Note className="mb-5 flex flex-wrap items-center justify-between gap-2">
                    <span>
                        <b>{listing.name}</b>, {listing.address}
                    </span>
                    {lookup && (
                        <Button
                            look="quiet"
                            onClick={() => {
                                sessionStorage.removeItem(CHECKED);
                                setPicked(null);
                                if (checked) location.reload();
                            }}
                        >
                            Change
                        </Button>
                    )}
                </Note>
            )}
            <form
                className="space-y-5"
                onSubmit={async (e) => {
                    e.preventDefault();
                    const fields = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
                    const { term, ...rest } = fields;
                    setBusy(true);
                    setError("");
                    const result = await api<{ shop: { id: string } }>("/api/shops", {
                        body: { ...rest, ...(term ? { term } : {}), ...(listing ? { ticket: listing.ticket } : {}) },
                    });
                    if (!result.success) {
                        setBusy(false);
                        return setError(result.error);
                    }
                    sessionStorage.removeItem(CHECKED);
                    chooseShop(result.shop.id);
                    location.href = listing ? "/dashboard/ranking" : "/dashboard";
                }}
            >
                {forOther && (
                    <Field label="Owner's mobile number">
                        <input name="ownerPhone" required type="tel" className={inputClass} />
                    </Field>
                )}
                <div className="grid gap-5 sm:grid-cols-2">
                    <Field label="Business name">
                        <input name="name" required maxLength={80} defaultValue={listing?.name.slice(0, 80) || where.name} className={inputClass} />
                    </Field>
                    <Field label="What kind of business is it?">
                        <input name="category" required maxLength={60} defaultValue={listing?.category || ""} placeholder="Dentist, saree shop, AC repair" className={inputClass} />
                    </Field>
                    <Field label="City">
                        <input name="city" required maxLength={60} defaultValue={city} className={inputClass} />
                    </Field>
                    <Field label="Country">
                        <select name="country" defaultValue={fromCheck ? checked.country : where.country} className={inputClass}>
                            <CountryOptions />
                        </select>
                    </Field>
                </div>
                {listing && (
                    <Field label="What do customers type to find you?" hint="We check your position for this search. You can change it later.">
                        <input name="term" required minLength={3} maxLength={60} defaultValue={fromCheck ? checked.term : ""} placeholder="dentist near me" className={inputClass} />
                    </Field>
                )}
                {error && <Note tone="bad">{error}</Note>}
                <Button type="submit" disabled={busy}>
                    {busy ? "Adding…" : "Add business"}
                </Button>
            </form>
        </Card>
    );
}

const CountryOptions = () =>
    Object.entries(COUNTRIES).map(([code, c]) => (
        <option key={code} value={code}>
            {c.name}
        </option>
    ));

function CountrySelect({ value, onChange }: { value: string; onChange: (code: string) => void }) {
    return (
        <select value={value} onChange={(e) => onChange(e.target.value)} className={inputClass}>
            <CountryOptions />
        </select>
    );
}
