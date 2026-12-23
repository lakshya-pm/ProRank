"use client";

import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil } from "lucide-react";
import type { Product } from "@prisma/client";
import { api } from "@/lib/client";
import { country, price } from "@/lib/countries";
import { Action } from "@/components/action";
import { PhotoInput } from "@/components/photo-input";
import { Button, Card, Empty, Field, inputClass, Note } from "@/components/ui";

export function Catalogue({ shopId, country: code, products }: { shopId: string; country: string; products: Product[] }) {
    const [adding, setAdding] = useState<"one" | "list" | null>(products.length === 0 ? "list" : null);
    const [editing, setEditing] = useState<string | null>(null);
    return (
        <div className="space-y-5">
            <div className="flex flex-wrap gap-3">
                <Button look={adding === "one" ? "primary" : "plain"} onClick={() => setAdding(adding === "one" ? null : "one")}>
                    Add one
                </Button>
                <Button look={adding === "list" ? "primary" : "plain"} onClick={() => setAdding(adding === "list" ? null : "list")}>
                    Paste a price list
                </Button>
            </div>
            {adding === "one" && <ProductForm path={`/api/shops/${shopId}/products`} method="POST" symbol={country(code).symbol} done={() => setAdding(null)} />}
            {adding === "list" && <ListForm shopId={shopId} done={() => setAdding(null)} />}

            {products.length === 0 ? (
                <Empty title="Nothing here yet">Start with the five things customers ask for most.</Empty>
            ) : (
                <Card className="py-1">
                    <ul className="divide-y divide-line">
                        {products.map((p) =>
                            editing === p.id ? (
                                <li key={p.id} className="py-4">
                                    <ProductForm path={`/api/products/${p.id}`} method="PATCH" product={p} symbol={country(code).symbol} done={() => setEditing(null)} />
                                </li>
                            ) : (
                                <li key={p.id} className="flex items-center gap-3 py-3">
                                    {p.photoUrl && <Image src={p.photoUrl} alt="" width={56} height={56} unoptimized className="size-14 rounded object-cover" />}
                                    <div className="min-w-0 flex-1">
                                        <p className="font-semibold leading-snug">
                                            {p.name} {p.localName && <span className="font-normal text-body">{p.localName}</span>}
                                        </p>
                                        <p className="text-body">
                                            {p.price ? `${price(p.price, code)}${p.unit ? ` / ${p.unit}` : ""}` : "Ask for price"}
                                            {!p.inStock && <span className="text-bad"> · Not available</span>}
                                        </p>
                                    </div>
                                    <Button look="quiet" onClick={() => setEditing(p.id)} aria-label={`Edit ${p.name}`}>
                                        <Pencil className="size-5" aria-hidden />
                                    </Button>
                                </li>
                            ),
                        )}
                    </ul>
                </Card>
            )}
        </div>
    );
}

function ListForm({ shopId, done }: { shopId: string; done: () => void }) {
    const router = useRouter();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    return (
        <Card>
            <form
                className="space-y-3"
                onSubmit={async (e) => {
                    e.preventDefault();
                    const list = new FormData(e.currentTarget).get("list");
                    setBusy(true);
                    setError("");
                    const result = await api(`/api/shops/${shopId}/products`, { body: { list } });
                    setBusy(false);
                    if (!result.success) return setError(result.error);
                    done();
                    router.refresh();
                }}
            >
                <Field label="One product or service on each line" hint="Add the price if you want to show it. Copying your list from WhatsApp works.">
                    <textarea name="list" required rows={7} placeholder={"Teeth cleaning 800\nRoot canal 4500 per tooth\nBraces"} className={inputClass} />
                </Field>
                {error && <Note tone="bad">{error}</Note>}
                <Button type="submit" disabled={busy}>
                    {busy ? "Adding…" : "Add all"}
                </Button>
            </form>
        </Card>
    );
}

function ProductForm({ path, method, product, symbol, done }: { path: string; method: "POST" | "PATCH"; product?: Product; symbol: string; done: () => void }) {
    const router = useRouter();
    const [photoUrl, setPhotoUrl] = useState(product?.photoUrl ?? null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    return (
        <Card>
            <form
                className="space-y-4"
                onSubmit={async (e) => {
                    e.preventDefault();
                    const { inStock, ...fields } = Object.fromEntries(new FormData(e.currentTarget));
                    setBusy(true);
                    setError("");
                    const result = await api(path, { method, body: { ...fields, inStock: inStock === "on", photoUrl } });
                    setBusy(false);
                    if (!result.success) return setError(result.error);
                    done();
                    router.refresh();
                }}
            >
                <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Product or service">
                        <input name="name" required maxLength={80} defaultValue={product?.name} className={inputClass} />
                    </Field>
                    <Field label="Name in another language (optional)">
                        <input name="localName" maxLength={80} lang="hi" defaultValue={product?.localName || ""} className={inputClass} />
                    </Field>
                    <Field label={`Price in ${symbol.trim()} (optional)`}>
                        <input name="price" inputMode="decimal" defaultValue={product?.price ? product.price / 100 : ""} className={inputClass} />
                    </Field>
                    <Field label="For how much? (optional)">
                        <input name="unit" maxLength={20} placeholder="visit, kg, piece" defaultValue={product?.unit || ""} className={inputClass} />
                    </Field>
                </div>
                <PhotoInput value={photoUrl} onChange={setPhotoUrl} />
                <label className="flex items-center gap-3">
                    <input type="checkbox" name="inStock" defaultChecked={product?.inStock ?? true} className="size-5 accent-brand" /> Available
                </label>
                {error && <Note tone="bad">{error}</Note>}
                <div className="flex flex-wrap items-center gap-3">
                    <Button type="submit" disabled={busy}>
                        {busy ? "Saving…" : "Save"}
                    </Button>
                    <Button look="plain" onClick={done}>
                        Cancel
                    </Button>
                    {product && (
                        <Action path={path} method="DELETE" look="danger" confirm="Delete it?">
                            Delete
                        </Action>
                    )}
                </div>
            </form>
        </Card>
    );
}
