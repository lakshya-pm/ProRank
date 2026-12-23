import type { Metadata } from "next";
import { requireShop } from "@/lib/dashboard";
import { configured } from "@/lib/env";
import { Empty, PageTitle } from "@/components/ui";
import { Nearby } from "./nearby";

export const metadata: Metadata = { title: "Nearby shops" };

export default async function NearbyPage() {
    const { shop } = await requireShop();
    return (
        <>
            <PageTitle title="You and nearby shops">See where you stand on Google Maps against shops in {shop.market.name} selling the same things.</PageTitle>
            {configured.places() ? (
                <Nearby key={shop.id} shopId={shop.id} linked={!!shop.googlePlaceId} />
            ) : (
                <Empty title="Not open yet">This needs a Google Maps connection that has not been set up yet. It will not show guessed numbers.</Empty>
            )}
        </>
    );
}
