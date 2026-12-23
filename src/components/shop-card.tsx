import Image from "next/image";
import Link from "next/link";
import { BadgeCheck } from "lucide-react";
import type { Product, Shop } from "@prisma/client";
import { Signboard } from "./signboard";
import { openNow, type Hours } from "@/lib/categories";

export function ShopCard({ shop, marketSlug }: { shop: Shop & { products: Product[] }; marketSlug: string }) {
    const now = openNow(shop.hours as Hours | null);
    const photos = shop.products.filter((p) => p.photoUrl).slice(0, 3);
    return (
        <Link
            href={`/m/${marketSlug}/${shop.slug}`}
            className="flex flex-col rounded-lg border border-line bg-paper p-3 transition-colors hover:border-brand"
        >
            <Signboard name={shop.name} localName={shop.localName} color={shop.signColor} />
            <div className="flex flex-1 flex-col px-1 pt-3">
                <p className="font-medium">{shop.category}</p>
                <p className="text-body">{[shop.shopNumber && `Shop ${shop.shopNumber}`, shop.lane].filter(Boolean).join(", ")}</p>
                {shop.products.length > 0 && <p className="mt-1 line-clamp-2 text-body">{shop.products.map((p) => p.name).join(", ")}</p>}
                {photos.length > 0 && (
                    <div className="mt-3 grid grid-cols-3 gap-2">
                        {photos.map((p) => (
                            <Image key={p.id} src={p.photoUrl!} alt={p.name} width={160} height={160} unoptimized className="aspect-square w-full rounded object-cover" />
                        ))}
                    </div>
                )}
                <p className="mt-auto flex flex-wrap items-center gap-x-4 pt-3 text-[15px]">
                    {now && <span className={now.open ? "font-medium text-brand" : "text-quiet"}>{now.label}</span>}
                    {shop.sellsAs !== "RETAIL" && <span className="text-body">Wholesale</span>}
                    {shop.visitedAt && (
                        <span className="inline-flex items-center gap-1 text-body">
                            <BadgeCheck className="size-4 text-brand" aria-hidden /> Visited by ProRank
                        </span>
                    )}
                    {shop.isExample && <span className="font-medium text-warn">Example shop</span>}
                </p>
            </div>
        </Link>
    );
}
