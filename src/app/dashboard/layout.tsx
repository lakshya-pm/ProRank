import type { Metadata } from "next";
import { isAdmin, isPartner } from "@/lib/auth";
import { myShops } from "@/lib/dashboard";
import prisma from "@/lib/prisma";
import { Shell } from "./shell";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: { default: "Your business", template: "%s | ProRank" }, robots: { index: false } };

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
    const { user, shops, activeId } = await myShops();
    const [chats, notes] = activeId
        ? await Promise.all([
              prisma.conversation.count({ where: { shopId: activeId, needsOwner: true } }),
              prisma.shopMessage.count({ where: { shopId: activeId, readAt: null } }),
          ])
        : [0, 0];
    return (
        <Shell
            shops={shops}
            activeId={activeId}
            waiting={{ "/dashboard/whatsapp": chats, "/dashboard/reviews": notes }}
            partner={isPartner(user)}
            admin={isAdmin(user)}
        >
            {children}
        </Shell>
    );
}
