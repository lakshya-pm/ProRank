import type { Metadata } from "next";
import { MessageCircle, Phone } from "lucide-react";
import prisma from "@/lib/prisma";
import { requireShop } from "@/lib/dashboard";
import { formatDate } from "@/lib/utils";
import { chatLink } from "@/lib/whatsapp";
import { Action } from "@/components/action";
import { Card, Empty, PageTitle } from "@/components/ui";

export const metadata: Metadata = { title: "Messages" };

export default async function MessagesPage() {
    const { shop } = await requireShop();
    const messages = await prisma.shopMessage.findMany({ where: { shopId: shop.id }, orderBy: { createdAt: "desc" }, take: 100 });
    const unread = messages.some((m) => !m.readAt);
    return (
        <>
            <PageTitle
                title="Messages"
                action={
                    unread && (
                        <Action path={`/api/shops/${shop.id}/messages`} method="PATCH" look="plain">
                            Mark all as read
                        </Action>
                    )
                }
            >
                Enquiries from your page and private notes from your QR code. Only you can see them.
            </PageTitle>
            {messages.length === 0 ? (
                <Empty title="No messages yet">When a buyer writes from your page, it shows here. WhatsApp chats go straight to your phone.</Empty>
            ) : (
                <ul className="space-y-3">
                    {messages.map((m) => (
                        <li key={m.id}>
                            <Card className={m.readAt ? "" : "border-brand"}>
                                <p className="flex flex-wrap items-baseline justify-between gap-2">
                                    <span className="font-bold">{m.name || "No name given"}</span>
                                    <span className="text-[15px] text-quiet">
                                        {!m.readAt && <b className="text-brand">New · </b>}
                                        {m.kind === "ENQUIRY" ? "Enquiry" : "Private note"}, {formatDate(m.createdAt)}
                                    </span>
                                </p>
                                <p className="mt-1 whitespace-pre-line break-words">{m.message}</p>
                                {m.phone && (
                                    <p className="mt-3 flex flex-wrap gap-4">
                                        <a href={chatLink(m.phone, `Hello${m.name ? ` ${m.name}` : ""}, this is ${shop.name}.`)} target="_blank" rel="noopener" className="inline-flex items-center gap-2 font-medium text-brand">
                                            <MessageCircle className="size-5" aria-hidden /> WhatsApp
                                        </a>
                                        <a href={`tel:+91${m.phone}`} className="inline-flex items-center gap-2 font-medium text-brand">
                                            <Phone className="size-5" aria-hidden /> {m.phone}
                                        </a>
                                    </p>
                                )}
                            </Card>
                        </li>
                    ))}
                </ul>
            )}
        </>
    );
}
