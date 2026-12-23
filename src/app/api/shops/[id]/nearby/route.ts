import { route } from "@/lib/http";
import { withCoins } from "@/lib/billing";
import { COIN_COSTS } from "@/lib/plans";
import { compare, getPlace, searchPlaces } from "@/lib/places";
import { managedShop } from "@/lib/shops";

/** Compares the shop with others selling the same thing nearby, using live Google Maps results. */
export const POST = route({ access: "user" }, async ({ user, params }) => {
    const shop = await managedShop(user, params.id);
    return withCoins(shop.ownerId, COIN_COSTS.NEARBY, "Nearby shops check", async () => {
        const query = `${shop.category} shop near ${shop.market.name}, ${shop.market.city}`;
        const [you, found] = await Promise.all([
            shop.googlePlaceId ? getPlace(shop.googlePlaceId) : null,
            searchPlaces(query, 15),
        ]);
        return { query, checkedAt: new Date().toISOString(), ...compare(you, found) };
    });
});
