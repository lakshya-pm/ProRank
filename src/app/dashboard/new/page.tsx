import type { Metadata } from "next";
import { isPartner } from "@/lib/auth";
import { requireUser } from "@/lib/dashboard";
import { configured } from "@/lib/env";
import { PageTitle } from "@/components/ui";
import { NewBusiness } from "./form";

export const metadata: Metadata = { title: "Add a business" };

export default async function NewBusinessPage({ searchParams }: { searchParams: Promise<{ for?: string }> }) {
    const user = await requireUser();
    const forOther = isPartner(user) && (await searchParams).for === "owner";
    return (
        <>
            <PageTitle title={forOther ? "Add a business for its owner" : "Add your business"}>
                {forOther ? "It belongs to the owner's mobile number. They can sign in with it at any time." : "Find it on Google Maps, so we know where to measure from."}
            </PageTitle>
            <NewBusiness forOther={forOther} lookup={configured.ranks()} />
        </>
    );
}
