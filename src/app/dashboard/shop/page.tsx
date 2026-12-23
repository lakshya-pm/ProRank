import type { Metadata } from "next";
import { activePlan } from "@/lib/billing";
import { requireShop } from "@/lib/dashboard";
import { PLANS } from "@/lib/plans";
import type { Hours } from "@/lib/categories";
import { PageTitle } from "@/components/ui";
import { ShopForm } from "./form";

export const metadata: Metadata = { title: "Shop page" };

export default async function ShopSettingsPage() {
    const { shop } = await requireShop();
    const plan = await activePlan(shop.ownerId);
    return (
        <>
            <PageTitle title="Your shop page">This is what buyers see. Changes show at once.</PageTitle>
            <ShopForm key={shop.id} shop={{ ...shop, hours: (shop.hours || {}) as Hours }} autopilotPlan={PLANS[plan.id].autopilot} />
        </>
    );
}
