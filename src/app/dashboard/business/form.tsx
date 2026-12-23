"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Shop } from "@prisma/client";
import { LANGUAGES, SIGN_COLORS, type Hours } from "@/lib/categories";
import { api } from "@/lib/client";
import { COUNTRIES } from "@/lib/countries";
import { cn } from "@/lib/utils";
import { HoursInput } from "@/components/hours-input";
import { PhotoInput } from "@/components/photo-input";
import { Button, Card, Field, inputClass, Note } from "@/components/ui";

export function BusinessForm({ shop, paid }: { shop: Omit<Shop, "hours"> & { hours: Hours }; paid: { replies: boolean; social: boolean } }) {
    const router = useRouter();
    const [form, setForm] = useState({
        name: shop.name,
        category: shop.category,
        description: shop.description || "",
        address: shop.address || "",
        city: shop.city || "",
        country: shop.country,
        whatsapp: shop.whatsapp || "",
        phone: shop.phone || "",
        website: shop.website || "",
        hours: shop.hours,
        photoUrl: shop.photoUrl,
        signColor: shop.signColor,
        postLanguage: shop.postLanguage,
        postsPerWeek: shop.postsPerWeek,
        autopilot: shop.autopilot,
        autoReply: shop.autoReply,
        autoPost: shop.autoPost,
    });
    const [state, setState] = useState<"idle" | "saving" | "saved">("idle");
    const [error, setError] = useState("");
    const set = (change: Partial<typeof form>) => {
        setForm((f) => ({ ...f, ...change }));
        setState("idle");
    };
    const text = (key: "name" | "category" | "address" | "city" | "whatsapp" | "phone" | "website") => ({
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
    const check = (key: "autopilot" | "autoReply" | "autoPost", label: string, hint: string) => (
        <label className="flex items-start gap-3">
            <input type="checkbox" checked={form[key]} onChange={(e) => set({ [key]: e.target.checked })} className="mt-1 size-5 accent-brand" />
            <span>
                <span className="block font-semibold">{label}</span>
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
                <h2 className="text-lg font-bold">About the business</h2>
                <div className="grid gap-5 sm:grid-cols-2">
                    <Field label="Business name">
                        <input required maxLength={80} {...text("name")} />
                    </Field>
                    <Field label="What kind of business is it?" hint="In your customers' words: dentist, saree shop, AC repair">
                        <input required maxLength={60} {...text("category")} />
                    </Field>
                    <Field label="Address" className="sm:col-span-2">
                        <input maxLength={200} {...text("address")} />
                    </Field>
                    <Field label="City">
                        <input maxLength={60} {...text("city")} />
                    </Field>
                    <Field label="Country">
                        <select value={form.country} onChange={(e) => set({ country: e.target.value })} className={inputClass}>
                            {Object.entries(COUNTRIES).map(([code, c]) => (
                                <option key={code} value={code}>
                                    {c.name}
                                </option>
                            ))}
                        </select>
                    </Field>
                    <Field label="Phone for calls">
                        <input type="tel" {...text("phone")} />
                    </Field>
                    <Field label="WhatsApp number">
                        <input type="tel" {...text("whatsapp")} />
                    </Field>
                    <Field label="Website or social page">
                        <input maxLength={300} {...text("website")} />
                    </Field>
                </div>
                <Field label="About it" hint="Posts and WhatsApp answers use this.">
                    <textarea rows={4} maxLength={750} value={form.description} onChange={(e) => set({ description: e.target.value })} className={inputClass} />
                </Field>
                <div>
                    <p className="mb-1 font-semibold">Main photo</p>
                    <PhotoInput value={form.photoUrl} onChange={(photoUrl) => set({ photoUrl })} />
                </div>
                <fieldset>
                    <legend className="mb-2 font-semibold">Colour of your QR poster</legend>
                    <div className="flex flex-wrap gap-2">
                        {Object.entries(SIGN_COLORS).map(([name, value]) => (
                            <button
                                key={name}
                                type="button"
                                aria-label={name}
                                aria-pressed={form.signColor === name}
                                onClick={() => set({ signColor: name })}
                                style={{ background: value }}
                                className={cn("size-11 rounded-lg border-4", form.signColor === name ? "border-[#d97706]" : "border-paper")}
                            />
                        ))}
                    </div>
                </fieldset>
                <HoursInput value={form.hours} onChange={(hours) => set({ hours })} />
            </Card>

            <Card className="space-y-4" id="autopilot">
                <h2 className="text-lg font-bold">Autopilot</h2>
                {!paid.replies && <Note>Autopilot starts with the Starter plan. Your choices here begin to work when you have it.</Note>}
                {paid.replies && !paid.social && <Note>Posts are part of the Full Automation plan.</Note>}
                {check("autopilot", "Run autopilot every day", "It checks reviews and rankings and writes drafts. They wait for you, unless you allow more below.")}
                {check("autoPost", "Publish posts without asking me", "They go to the accounts you connected.")}
                {check("autoReply", "Send replies to 4 and 5-star reviews without asking me", "Replies to unhappy customers always wait for you.")}
                <Field label="Posts each week" className="max-w-xs">
                    <select value={form.postsPerWeek} onChange={(e) => set({ postsPerWeek: Number(e.target.value) })} className={inputClass}>
                        {[0, 1, 2, 3, 5, 7].map((n) => (
                            <option key={n} value={n}>
                                {n === 0 ? "None" : n === 7 ? "7, one every day" : n}
                            </option>
                        ))}
                    </select>
                </Field>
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
