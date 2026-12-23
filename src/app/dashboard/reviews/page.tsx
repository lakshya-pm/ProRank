import type { Metadata } from "next";
import type { ShopMessage } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireShop } from "@/lib/dashboard";
import { fullNumber } from "@/lib/countries";
import { formatDate } from "@/lib/utils";
import { Action } from "@/components/action";
import { Card, Empty, LinkButton, PageTitle } from "@/components/ui";
import { ReviewCard } from "./review";

export const metadata: Metadata = { title: "Reviews" };

export default async function ReviewsPage() {
    const { shop } = await requireShop();
    const notes = await prisma.shopMessage.findMany({ where: { shopId: shop.id }, orderBy: { createdAt: "desc" }, take: 50 });
    if (!shop.locationId) {
        return (
            <>
                <PageTitle title="Google reviews" />
                <Empty title="Connect Google to answer reviews here">
                    <p>You can put up the QR poster and collect reviews without this.</p>
                    <div className="mt-4 flex flex-wrap justify-center gap-3">
                        <LinkButton href="/dashboard/connections">Connect Google</LinkButton>
                        <LinkButton href="/dashboard/poster" look="plain">
                            QR poster
                        </LinkButton>
                    </div>
                </Empty>
                <Notes shopId={shop.id} country={shop.country} notes={notes} />
            </>
        );
    }
    const reviews = await prisma.review.findMany({ where: { locationId: shop.locationId }, orderBy: { reviewDate: "desc" }, take: 100 });
    // Reviews without an answer first, newest first in each group.
    reviews.sort((a, b) => Number(!!a.reply) - Number(!!b.reply));
    return (
        <>
            <PageTitle
                title="Google reviews"
                action={
                    <Action path={`/api/shops/${shop.id}/reviews`} look="plain" busy="Checking…">
                        Check for new reviews
                    </Action>
                }
            >
                Your reply is public on Google.
            </PageTitle>
            {reviews.length === 0 ? (
                <Empty title="No reviews here yet">Press “Check for new reviews” to bring them in from Google.</Empty>
            ) : (
                <div className="space-y-3">
                    {reviews.map((r) => (
                        <ReviewCard
                            key={r.id}
                            review={{ id: r.id, rating: r.rating, reviewer: r.reviewer, content: r.content, reply: r.reply, draft: r.replyDraft, date: r.reviewDate.toISOString() }}
                        />
                    ))}
                </div>
            )}
            <Notes shopId={shop.id} country={shop.country} notes={notes} />
        </>
    );
}

/** What customers wrote on the QR page. Only the business sees it. */
function Notes({ shopId, country, notes }: { shopId: string; country: string; notes: ShopMessage[] }) {
    if (notes.length === 0) return null;
    return (
        <Card className="mt-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h2 className="text-lg font-bold">Private notes from your QR</h2>
                    <p className="text-body">Not public. Everyone who scans can leave a note, a Google review, or both.</p>
                </div>
                {notes.some((n) => !n.readAt) && (
                    <Action path={`/api/shops/${shopId}/messages`} method="PATCH" look="plain">
                        Mark all as read
                    </Action>
                )}
            </div>
            <ul className="mt-2 divide-y divide-line">
                {notes.map((n) => {
                    const number = n.phone && fullNumber(n.phone, country);
                    return (
                        <li key={n.id} className="py-3">
                            <p className="flex flex-wrap items-baseline justify-between gap-2">
                                <b>{n.name || "No name given"}</b>
                                <span className="text-sm text-quiet">
                                    {!n.readAt && <b className="text-brand">New · </b>}
                                    {formatDate(n.createdAt)}
                                </span>
                            </p>
                            <p className="whitespace-pre-line break-words">{n.message}</p>
                            {number ? (
                                <a href={`tel:${number}`} className="font-semibold text-brand">
                                    {number}
                                </a>
                            ) : (
                                n.phone && <span className="text-body">{n.phone}</span>
                            )}
                        </li>
                    );
                })}
            </ul>
        </Card>
    );
}
