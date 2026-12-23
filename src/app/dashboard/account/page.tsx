import type { Metadata } from "next";
import { requireUser } from "@/lib/dashboard";
import { indianMobile } from "@/lib/utils";
import { PageTitle } from "@/components/ui";
import { AccountForms } from "./forms";

export const metadata: Metadata = { title: "Account" };

export default async function AccountPage() {
    const user = await requireUser();
    return (
        <>
            <PageTitle title="Your account" />
            <AccountForms name={user.name || ""} phone={indianMobile(user.phone)} email={user.emailVerified ? user.email : null} />
        </>
    );
}
