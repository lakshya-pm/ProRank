import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Star } from "lucide-react";
import prisma from "@/lib/prisma";
import { googleLink, reviewLink } from "@/lib/shops";
import { MessageForm } from "@/components/message-form";
import { Signboard } from "@/components/signboard";
import { TrackLink, TrackView } from "@/components/track";
import { Card, Note } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Leave a review", robots: { index: false } };

/**
 * Where a shop's QR code leads.
 *
 * Google does not let businesses ask only happy customers for reviews, or steer unhappy ones away
 * (https://support.google.com/contributionpolicy/answer/7400114). So this page never asks for a rating.
 * Every visitor sees the same Google button and the same private message form.
 */
export default async function ReviewPage({ params }: { params: Promise<{ code: string }> }) {
    const { code } = await params;
    const shop = await prisma.shop.findUnique({ where: { code } });

    if (!shop) {
        // Codes printed before shop pages existed.
        const old = await prisma.magicQr.findUnique({ where: { shortCode: code }, include: { location: true } });
        if (!old) notFound();
        const link = old.location.googleReviewUrl && googleLink(old.location.googleReviewUrl);
        return (
            <Shell>
                <Signboard name={old.location.name} color="green" as="h1" />
                {link ? <GoogleButton href={link} /> : <Note>Thank you for visiting. Please tell the shop how it was.</Note>}
            </Shell>
        );
    }
    if (shop.status !== "LIVE") notFound();
    const link = reviewLink(shop);

    return (
        <Shell>
            <TrackView shop={shop.id} type="QR_SCAN" />
            <Signboard name={shop.name} localName={shop.localName} color={shop.signColor} as="h1" />
            {link ? (
                <div>
                    <p className="mb-3 text-center text-lg">
                        How was it? Your honest review helps other buyers.
                        <br />
                        <span lang="hi">कैसा लगा? आपका सच्चा रिव्यू दूसरों के काम आएगा।</span>
                    </p>
                    <TrackLink shop={shop.id} type="REVIEW_TAP" href={link} className={googleClass}>
                        <GoogleLabel />
                    </TrackLink>
                </div>
            ) : (
                <Note>This shop has not linked its Google page yet. You can still send a message below.</Note>
            )}
            <Card>
                <h2 className="mb-3 text-lg font-bold">Want to tell the shop something privately?</h2>
                <MessageForm shop={shop.id} kind="FEEDBACK" />
            </Card>
        </Shell>
    );
}

const googleClass =
    "flex min-h-14 items-center justify-center gap-2 rounded-md bg-brand px-4 py-3 text-lg font-medium text-white hover:bg-brand-dark";

function GoogleLabel() {
    return (
        <>
            <Star className="size-6" aria-hidden /> Write a Google review
        </>
    );
}

function GoogleButton({ href }: { href: string }) {
    return (
        <a href={href} className={googleClass}>
            <GoogleLabel />
        </a>
    );
}

function Shell({ children }: { children: React.ReactNode }) {
    return (
        <main className="mx-auto min-h-screen max-w-md space-y-5 px-4 py-6">
            {children}
            <p className="text-center text-[15px] text-quiet">Page by ProRank</p>
        </main>
    );
}
