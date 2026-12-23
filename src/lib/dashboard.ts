import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { User } from "@prisma/client";
import prisma from "./prisma";
import { currentUser, isAdmin } from "./auth";
import { managedShopsWhere } from "./shops";

export const SHOP_COOKIE = "prorank-shop";

export const requireUser = cache(async (): Promise<User> => {
    const user = await currentUser();
    if (!user) redirect("/login");
    return user;
});

const full = { products: { orderBy: { sort: "asc" as const } }, terms: { orderBy: { createdAt: "asc" as const } }, owner: { select: { coinBalance: true, phone: true } } };

/** The shops this person manages, and the one they are working on now. */
export const myShops = cache(async () => {
    const user = await requireUser();
    const shops = await prisma.shop.findMany({
        where: managedShopsWhere(user),
        orderBy: { createdAt: "asc" },
        select: { id: true, name: true, city: true },
    });
    const chosen = (await cookies()).get(SHOP_COOKIE)?.value;
    let activeId = shops.find((s) => s.id === chosen)?.id ?? shops[0]?.id;
    // Admins can open any shop to help its owner.
    if (chosen && isAdmin(user) && activeId !== chosen) {
        const other = await prisma.shop.findUnique({ where: { id: chosen }, select: { id: true, name: true, city: true } });
        if (other) {
            shops.unshift(other);
            activeId = other.id;
        }
    }
    return { user, shops, activeId };
});

/** The shop being worked on, or a trip to the "add your shop" page when there is none. */
export async function requireShop() {
    const { user, activeId } = await myShops();
    if (!activeId) redirect("/dashboard/new");
    const shop = await prisma.shop.findUniqueOrThrow({ where: { id: activeId }, include: full });
    return { user, shop };
}
