import type { Metadata } from "next";
import { activePlan } from "@/lib/billing";
import { requireShop } from "@/lib/dashboard";
import { PLANS } from "@/lib/plans";
import { PageTitle } from "@/components/ui";
import { Products } from "./products";

export const metadata: Metadata = { title: "Products" };

export default async function ProductsPage() {
    const { shop } = await requireShop();
    const plan = PLANS[(await activePlan(shop.ownerId)).id];
    return (
        <>
            <PageTitle title="Products">
                Buyers find your shop by these names. {shop.products.length} of {plan.products} used on the {plan.name} plan.
            </PageTitle>
            <Products key={shop.id} shopId={shop.id} products={shop.products} />
        </>
    );
}
