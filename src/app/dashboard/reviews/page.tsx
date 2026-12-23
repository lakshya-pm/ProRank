import type { Metadata } from "next";
import prisma from "@/lib/prisma";
import { requireShop } from "@/lib/dashboard";
import { Action } from "@/components/action";
import { Empty, LinkButton, PageTitle } from "@/components/ui";
import { ReviewCard } from "./review";

export const metadata: Metadata = { title: "Reviews" };

export default async function ReviewsPage() {
    const { shop } = await requireShop();
    if (!shop.locationId) {
        return (
            <>
                <PageTitle title="Google reviews" />
                <Empty title="Connect Google to answer reviews here">
                    <p>You can put up the QR poster and collect reviews without this.</p>
                    <div className="mt-4 flex flex-wrap justify-center gap-3">
                        <LinkButton href="/dashboard/google">Connect Google</LinkButton>
                        <LinkButton href="/dashboard/poster" look="plain">
                            QR poster
                        </LinkButton>
                    </div>
                </Empty>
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
        </>
    );
}
