import type { Metadata } from "next";
import { activePlan } from "@/lib/billing";
import { requireShop } from "@/lib/dashboard";
import { PLANS } from "@/lib/plans";
import { PageTitle } from "@/components/ui";
import { Catalogue } from "./list";

export const metadata: Metadata = { title: "Catalogue" };

export default async function CataloguePage() {
    const { shop } = await requireShop();
    const plan = PLANS[(await activePlan(shop.ownerId)).id];
    return (
        <>
            <PageTitle title="Catalogue">
                What you sell or do. WhatsApp answers and posts are written from this list. {shop.products.length} of {plan.products} used on the {plan.name} plan.
            </PageTitle>
            <Catalogue key={shop.id} shopId={shop.id} country={shop.country} products={shop.products} />
        </>
    );
}
