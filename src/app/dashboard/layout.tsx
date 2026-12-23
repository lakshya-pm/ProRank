import type { Metadata } from "next";
import { isAdmin, isPartner } from "@/lib/auth";
import { myShops } from "@/lib/dashboard";
import prisma from "@/lib/prisma";
import { Shell } from "./shell";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: { default: "Your shop", template: "%s | ProRank" }, robots: { index: false } };

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
    const { user, shops, activeId } = await myShops();
    const unread = activeId ? await prisma.shopMessage.count({ where: { shopId: activeId, readAt: null } }) : 0;
    return (
        <Shell shops={shops} activeId={activeId} unread={unread} partner={isPartner(user)} admin={isAdmin(user)}>
            {children}
        </Shell>
    );
}
