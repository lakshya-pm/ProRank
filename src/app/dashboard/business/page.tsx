import type { Metadata } from "next";
import { activePlan } from "@/lib/billing";
import { requireShop } from "@/lib/dashboard";
import { PLANS } from "@/lib/plans";
import type { Hours } from "@/lib/categories";
import { PageTitle } from "@/components/ui";
import { BusinessForm } from "./form";

export const metadata: Metadata = { title: "Business and autopilot" };

export default async function BusinessPage() {
    const { shop } = await requireShop();
    const { replies, social } = PLANS[(await activePlan(shop.ownerId)).id];
    return (
        <>
            <PageTitle title="Business and autopilot">ProRank uses these details for posts, replies and WhatsApp answers. Your Google listing is not changed from here.</PageTitle>
            <BusinessForm
                key={shop.id}
                // The access key for WhatsApp never leaves the server.
                shop={{ ...shop, waToken: null, hours: (shop.hours || {}) as Hours }}
                paid={{ replies, social }}
            />
        </>
    );
}
