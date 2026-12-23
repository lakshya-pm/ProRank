"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Shop } from "@prisma/client";
import { CATEGORIES, DAYS, LANGUAGES, SIGN_COLORS, type Hours } from "@/lib/categories";
import { api } from "@/lib/client";
import { cn } from "@/lib/utils";
import { PhotoInput } from "@/components/photo-input";
import { Signboard } from "@/components/signboard";
import { Button, Card, Field, inputClass, Note } from "@/components/ui";

const SPOKEN = ["Hindi", "Marathi", "English", "Gujarati", "Urdu", "Tamil", "Telugu", "Bengali", "Punjabi", "Kannada"];

export function ShopForm({ shop, autopilotPlan }: { shop: Omit<Shop, "hours"> & { hours: Hours }; autopilotPlan: boolean }) {
    const router = useRouter();
    const [form, setForm] = useState({
        name: shop.name,
        localName: shop.localName || "",
        category: shop.category,
        description: shop.description || "",
        sellsAs: shop.sellsAs,
        minOrder: shop.minOrder || "",
        shopNumber: shop.shopNumber || "",
        lane: shop.lane || "",
        landmark: shop.landmark || "",
        whatsapp: shop.whatsapp || "",
        phone: shop.phone || "",
        languages: shop.languages,
        hours: shop.hours,
        photoUrl: shop.photoUrl,
        signColor: shop.signColor,
        postLanguage: shop.postLanguage,
        autopilot: shop.autopilot,
        autoReply: shop.autoReply,
        autoPost: shop.autoPost,
    });
    const [state, setState] = useState<"idle" | "saving" | "saved" | "writing">("idle");
    const [error, setError] = useState("");
    const set = (change: Partial<typeof form>) => {
        setForm((f) => ({ ...f, ...change }));
        setState("idle");
    };
    const text = (key: "name" | "localName" | "minOrder" | "shopNumber" | "lane" | "landmark" | "whatsapp" | "phone") => ({
        value: form[key],
        onChange: (e: React.ChangeEvent<HTMLInputElement>) => set({ [key]: e.target.value }),
        className: inputClass,
    });

    const save = async () => {
        setState("saving");
        setError("");
        const result = await api(`/api/shops/${shop.id}`, { method: "PATCH", body: form });
        setState(result.success ? "saved" : "idle");
        if (result.success) router.refresh();
        else setError(result.error);
    };
    const describe = async () => {
        setState("writing");
        setError("");
        const result = await api<{ description: string }>(`/api/shops/${shop.id}/write`, { body: { what: "description" } });
        setState("idle");
        if (result.success) set({ description: result.description });
        else setError(result.error);
    };
    const check = (key: "autopilot" | "autoReply" | "autoPost", label: string, hint: string) => (
        <label className="flex items-start gap-3">
            <input type="checkbox" checked={form[key]} onChange={(e) => set({ [key]: e.target.checked })} className="mt-1 size-5 accent-brand" />
            <span>
                <span className="block font-medium">{label}</span>
                <span className="block text-body">{hint}</span>
            </span>
        </label>
    );

    return (
        <form
            className="space-y-5"
            onSubmit={(e) => {
                e.preventDefault();
                save();
            }}
        >
            <Card className="space-y-5">
                <Signboard name={form.name || "Shop name"} localName={form.localName} line={form.category} color={form.signColor} size="page" as="p" />
                <fieldset>
                    <legend className="mb-2 font-medium">Board colour</legend>
                    <div className="flex flex-wrap gap-2">
                        {Object.entries(SIGN_COLORS).map(([name, value]) => (
                            <button
                                key={name}
                                type="button"
                                aria-label={name}
                                aria-pressed={form.signColor === name}
                                onClick={() => set({ signColor: name })}
                                style={{ background: value }}
                                className={cn("size-11 rounded-md border-4", form.signColor === name ? "border-[#e0a100]" : "border-paper")}
                            />
                        ))}
                    </div>
                </fieldset>
                <div className="grid gap-5 sm:grid-cols-2">
                    <Field label="Shop name">
                        <input required maxLength={80} {...text("name")} />
                    </Field>
                    <Field label="Name in Hindi or Marathi">
                        <input maxLength={80} lang="hi" {...text("localName")} />
                    </Field>
                    <Field label="What the shop sells">
                        <select value={form.category} onChange={(e) => set({ category: e.target.value })} className={inputClass}>
                            {CATEGORIES.map((c) => (
                                <option key={c}>{c}</option>
                            ))}
                        </select>
                    </Field>
                    <Field label="You sell">
                        <select value={form.sellsAs} onChange={(e) => set({ sellsAs: e.target.value as Shop["sellsAs"] })} className={inputClass}>
                            <option value="RETAIL">Retail</option>
                            <option value="BOTH">Retail and wholesale</option>
                            <option value="WHOLESALE">Wholesale only</option>
                        </select>
                    </Field>
                    {form.sellsAs !== "RETAIL" && (
                        <Field label="Minimum wholesale order" hint="For example: 5 kg, or ₹2,000">
                            <input maxLength={80} {...text("minOrder")} />
                        </Field>
                    )}
                </div>
                <Field label="About the shop">
                    <textarea rows={4} maxLength={700} value={form.description} onChange={(e) => set({ description: e.target.value })} className={inputClass} />
                </Field>
                <Button look="plain" onClick={describe} disabled={state === "writing"}>
                    {state === "writing" ? "Writing…" : "Write it for me (10 coins)"}
                </Button>
                <div>
                    <p className="mb-1 font-medium">Photo of the shop front</p>
                    <PhotoInput value={form.photoUrl} onChange={(photoUrl) => set({ photoUrl })} />
                </div>
            </Card>

            <Card className="space-y-5">
                <h2 className="text-lg font-bold">How buyers reach you</h2>
                <div className="grid gap-5 sm:grid-cols-2">
                    <Field label="WhatsApp number">
                        <input type="tel" {...text("whatsapp")} />
                    </Field>
                    <Field label="Phone number for calls" hint="Leave empty to use the WhatsApp number.">
                        <input type="tel" {...text("phone")} />
                    </Field>
                    <Field label="Shop number">
                        <input maxLength={40} {...text("shopNumber")} />
                    </Field>
                    <Field label="Lane or section">
                        <input maxLength={80} {...text("lane")} />
                    </Field>
                    <Field label="Near what?" hint="For example: opposite the clock tower">
                        <input maxLength={80} {...text("landmark")} />
                    </Field>
                </div>
                <fieldset>
                    <legend className="mb-2 font-medium">Languages you speak</legend>
                    <div className="flex flex-wrap gap-2">
                        {SPOKEN.map((l) => {
                            const on = form.languages.includes(l);
                            return (
                                <button
                                    key={l}
                                    type="button"
                                    aria-pressed={on}
                                    onClick={() => set({ languages: on ? form.languages.filter((x) => x !== l) : [...form.languages, l].slice(0, 8) })}
                                    className={cn("rounded-full border px-4 py-1.5", on ? "border-brand bg-brand text-white" : "border-line")}
                                >
                                    {l}
                                </button>
                            );
                        })}
                    </div>
                </fieldset>
            </Card>

            <Card>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-lg font-bold">Opening hours</h2>
                    <Button
                        look="quiet"
                        onClick={() => {
                            const first = Object.values(form.hours).find(Boolean) || (["10:00", "20:00"] as [string, string]);
                            set({ hours: Object.fromEntries(DAYS.map(([key]) => [key, key === "sun" ? null : first])) as Hours });
                        }}
                    >
                        Same hours Monday to Saturday
                    </Button>
                </div>
                <div className="divide-y divide-line">
                    {DAYS.map(([key, name]) => {
                        const day = form.hours[key];
                        const change = (value: [string, string] | null) => set({ hours: { ...form.hours, [key]: value } });
                        return (
                            <div key={key} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2">
                                <label className="flex w-36 items-center gap-3">
                                    <input type="checkbox" checked={!!day} onChange={(e) => change(e.target.checked ? ["10:00", "20:00"] : null)} className="size-5 accent-brand" />
                                    {name}
                                </label>
                                {day ? (
                                    <span className="flex items-center gap-2">
                                        <input type="time" aria-label={`${name} opens`} value={day[0]} onChange={(e) => change([e.target.value, day[1]])} className={cn(inputClass, "w-auto")} />
                                        to
                                        <input type="time" aria-label={`${name} closes`} value={day[1]} onChange={(e) => change([day[0], e.target.value])} className={cn(inputClass, "w-auto")} />
                                    </span>
                                ) : (
                                    <span className="text-quiet">Closed</span>
                                )}
                            </div>
                        );
                    })}
                </div>
            </Card>

            <Card className="space-y-4" id="autopilot">
                <h2 className="text-lg font-bold">Autopilot</h2>
                {!autopilotPlan && <Note>Autopilot is part of the Shop plan. Your choices here start working when you have it.</Note>}
                {check("autopilot", "Write posts and replies for me", "New drafts wait for you to check, unless you allow more below.")}
                {check("autoPost", "Publish the weekly post without asking me", "It goes to the accounts you connected.")}
                {check("autoReply", "Send replies to 4 and 5-star reviews without asking me", "Replies to unhappy customers always wait for you.")}
                <Field label="Language for posts" className="max-w-xs">
                    <select value={form.postLanguage} onChange={(e) => set({ postLanguage: e.target.value })} className={inputClass}>
                        {LANGUAGES.map((l) => (
                            <option key={l}>{l}</option>
                        ))}
                    </select>
                </Field>
            </Card>

            <div className="sticky bottom-20 space-y-2 lg:bottom-4">
                {error && <Note tone="bad">{error}</Note>}
                <Button type="submit" disabled={state === "saving"} className="w-full text-lg shadow-md sm:w-auto sm:px-10">
                    {state === "saving" ? "Saving…" : state === "saved" ? "Saved" : "Save"}
                </Button>
            </div>
        </form>
    );
}
