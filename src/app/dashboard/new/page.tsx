import type { Metadata } from "next";
import prisma from "@/lib/prisma";
import { isAdmin, isPartner } from "@/lib/auth";
import { requireUser } from "@/lib/dashboard";
import { PageTitle } from "@/components/ui";
import { NewShopForm } from "./form";

export const metadata: Metadata = { title: "Add a shop" };

export default async function NewShopPage({ searchParams }: { searchParams: Promise<{ for?: string }> }) {
    const user = await requireUser();
    const forOther = isPartner(user) && (await searchParams).for === "shopkeeper";
    const markets = await prisma.market.findMany({ where: { isActive: true }, orderBy: { name: "asc" }, select: { id: true, name: true, city: true } });
    return (
        <>
            <PageTitle title={forOther ? "Add a shopkeeper's shop" : "Add your shop"}>
                {forOther ? "The shop belongs to this mobile number. The shopkeeper can sign in with it at any time." : "Start with these. You can add photos and products next."}
            </PageTitle>
            <NewShopForm markets={markets} forOther={forOther} admin={isAdmin(user)} phone={/^\d{10}$/.test(user.phone) ? user.phone : ""} />
        </>
    );
}
