import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Phone } from "lucide-react";
import prisma from "@/lib/prisma";
import { activePlan } from "@/lib/billing";
import { canReply } from "@/lib/agent";
import { requireShop } from "@/lib/dashboard";
import { configured } from "@/lib/env";
import { PLANS } from "@/lib/plans";
import { cn, formatDate } from "@/lib/utils";
import { Action } from "@/components/action";
import { Card, Empty, LinkButton, Note, PageTitle } from "@/components/ui";
import { AgentNotes, MarkRead, Practice, Reply } from "./forms";

export const metadata: Metadata = { title: "WhatsApp" };

const NAMES: Record<string, string> = { AI: "Assistant", OWNER: "You" };

export default async function WhatsAppPage({ searchParams }: { searchParams: Promise<{ chat?: string }> }) {
    const { shop } = await requireShop();
    const open = (await searchParams).chat;
    const [chats, chat, plan] = await Promise.all([
        prisma.conversation.findMany({
            where: { shopId: shop.id },
            orderBy: [{ needsOwner: "desc" }, { customerAt: "desc" }],
            take: 50,
            include: { lines: { orderBy: { createdAt: "desc" }, take: 1 } },
        }),
        open ? prisma.conversation.findFirst({ where: { id: open, shopId: shop.id }, include: { lines: { orderBy: { createdAt: "desc" }, take: 100 } } }) : null,
        activePlan(shop.ownerId),
    ]);

    if (chat) {
        const name = chat.name || `+${chat.customer}`;
        return (
            <>
                <Link href="/dashboard/whatsapp" className="mb-3 inline-flex min-h-11 items-center gap-2 font-semibold text-brand">
                    <ArrowLeft className="size-5" aria-hidden /> All chats
                </Link>
                {!chat.readAt && <MarkRead key={chat.id} id={chat.id} />}
                <PageTitle
                    title={name}
                    action={
                        <a href={`tel:+${chat.customer}`} className="inline-flex min-h-11 items-center gap-2 font-semibold text-brand">
                            <Phone className="size-5" aria-hidden /> +{chat.customer}
                        </a>
                    }
                />
                <div className="space-y-4">
                    {chat.needsOwner ? (
                        <Note tone="warn" className="flex flex-wrap items-center justify-between gap-3">
                            <span>
                                <b>You are answering this chat.</b> {chat.reason}
                            </span>
                            {shop.agentOn && PLANS[plan.id].agent && (
                                <Action path={`/api/conversations/${chat.id}`} body={{ action: "handback" }} look="plain">
                                    Give it back to the assistant
                                </Action>
                            )}
                        </Note>
                    ) : (
                        <Note className="flex flex-wrap items-center justify-between gap-3">
                            <span>The assistant is answering this chat.</span>
                            <Action path={`/api/conversations/${chat.id}`} body={{ action: "take" }} look="plain">
                                Take over
                            </Action>
                        </Note>
                    )}
                    <Card className="space-y-2">
                        {[...chat.lines].reverse().map((l) => (
                            <div key={l.id} className={cn("w-fit max-w-[88%] rounded-xl px-4 py-2", l.from === "CUSTOMER" ? "bg-ground" : "ml-auto bg-brand-soft")}>
                                <p className="whitespace-pre-line break-words">{l.text}</p>
                                <p className="text-xs text-quiet">
                                    {NAMES[l.from] || name}, {time(l.createdAt)}
                                    {l.failed && <b className="text-bad"> · Not delivered</b>}
                                </p>
                            </div>
                        ))}
                    </Card>
                    {canReply(chat) ? (
                        <Reply key={chat.id} id={chat.id} />
                    ) : (
                        <Note tone="warn">WhatsApp only allows replies within 24 hours of the customer&apos;s last message. Call them, or write from your phone.</Note>
                    )}
                </div>
            </>
        );
    }

    return (
        <>
            <PageTitle title="WhatsApp">The assistant answers your customers from your catalogue, and hands over to you when it should.</PageTitle>
            <div className="space-y-5">
                {!PLANS[plan.id].agent ? (
                    <Note className="flex flex-wrap items-center justify-between gap-3">
                        <span>The assistant answers customers on the Full Automation plan. You can try it below on any plan.</span>
                        <LinkButton href="/dashboard/billing" look="plain">
                            See the plan
                        </LinkButton>
                    </Note>
                ) : (
                    !shop.waPhoneId && <Note tone="warn">Your WhatsApp number is not connected yet. We do that with you during setup. Write to founder@prorank.in.</Note>
                )}
                {shop.waPhoneId && !shop.agentOn && <Note tone="warn">The assistant is off, so every chat waits for you. You can switch it on below.</Note>}

                {chats.length > 0 ? (
                    <Card className="py-1">
                        <ul className="divide-y divide-line">
                            {chats.map((c) => (
                                <li key={c.id}>
                                    <Link href={`/dashboard/whatsapp?chat=${c.id}`} className="block py-3 hover:text-brand">
                                        <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                                            <b>{c.name || `+${c.customer}`}</b>
                                            <span className="text-sm text-quiet">{formatDate(c.customerAt)}</span>
                                        </span>
                                        <span className="block truncate text-body">{c.lines[0]?.text}</span>
                                        <span className="mt-1 flex gap-2 text-sm font-semibold">
                                            {c.needsOwner && <span className="rounded-full bg-warn-soft px-2 text-warn">Waiting for you</span>}
                                            {c.isLead && <span className="rounded-full bg-brand-soft px-2 text-brand-dark">Wants to buy</span>}
                                        </span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </Card>
                ) : (
                    shop.waPhoneId && <Empty title="No chats yet">When a customer writes to your WhatsApp number, the chat shows here.</Empty>
                )}

                <Practice key={`practice-${shop.id}`} shopId={shop.id} ai={configured.ai()} products={shop.products.length} />
                <AgentNotes key={shop.id} shopId={shop.id} on={shop.agentOn} notes={shop.agentNotes || ""} />
            </div>
        </>
    );
}

const time = (at: Date) => at.toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
