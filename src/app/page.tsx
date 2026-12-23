import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { configured } from "@/lib/env";
import { FreeCheck } from "@/components/free-check";
import { RankLegend, RankMap } from "@/components/rank-map";
import { CALL, cta, Site } from "@/components/site";

export const dynamic = "force-dynamic";

const EXAMPLE = [11, 6, 4, 7, 14, 8, 3, 2, 4, 9, 5, 2, 1, 2, 6, 7, 3, 2, 5, 12, 16, 9, 5, 11, null];

export default function HomePage() {
    return (
        <Site>
            <section id="check" className="grid scroll-mt-24 items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
                <div>
                    <h1 className="text-5xl font-black leading-[1.02] tracking-[-0.045em] text-balance sm:text-7xl">Your business, higher on Google Maps.</h1>
                    <p className="mt-6 max-w-xl text-lg text-fog">
                        ProRank shows where you come up when people nearby search. Then it does the work that helps you move up: reviews, posts,
                        your profile, and answers on WhatsApp.
                    </p>
                    <div className="mt-8 flex flex-wrap gap-3">
                        <a href={CALL} target="_blank" rel="noopener" className={cta.primary}>
                            Book a free call
                        </a>
                        <Link href="/pricing" className={cta.outline}>
                            See prices
                        </Link>
                    </div>
                </div>
                {configured.ranks() ? (
                    <FreeCheck />
                ) : (
                    <Example>
                        <RankMap dark cells={EXAMPLE} radius={1000} />
                        <RankLegend dark />
                    </Example>
                )}
            </section>

            <div id="features" className="mt-28 scroll-mt-24 space-y-20">
                <Feature
                    title="See your rank from every side"
                    text="Your position changes as customers move around your area. We search from 25 places around you, every week, and show what moved, who is above you and what they have that you don't."
                >
                    <Example>
                        <RankMap dark cells={EXAMPLE} radius={1000} />
                        <RankLegend dark />
                    </Example>
                </Feature>
                <Feature
                    title="Reviews that get asked for and answered"
                    text="One QR code at your counter takes every customer to your Google review page. Each review gets a reply written for you. You send it, or let ProRank thank the happy ones by itself."
                >
                    <Example>
                        <Bubble who="Google review, 4 stars">Good work and fair price. Had to wait 20 minutes though.</Bubble>
                        <Bubble mine who="Reply written by ProRank">
                            Thank you for coming in. You are right about the wait, and we are sorry. Please tell us a good time when you come next, and we will be ready for you.
                        </Bubble>
                    </Example>
                </Feature>
                <Feature
                    title="WhatsApp, answered day and night"
                    text="An AI agent answers customers in English, Hindi or Hinglish from your own price list, photos and hours. When it doesn't know, or someone wants to buy, it hands the chat to you."
                >
                    <Example>
                        <Bubble who="Customer, 11:40 pm">Bhaiya cotton kurti ka price kya hai? Kal khula hai?</Bubble>
                        <Bubble mine who="Your assistant">Cotton kurti ₹650 se shuru hai. Kal hum 11 am se 9 pm tak khule hain. Photo bhejun?</Bubble>
                    </Example>
                </Feature>
                <Feature
                    title="Posts that keep you active"
                    text="Up to one post a day for Google, Facebook and Instagram, written from what you really sell. Check them first or let them go out on their own."
                >
                    <Example>
                        <Bubble mine who="Google post">
                            The new cotton kurtis are in, from ₹650. Come and try them on. We are open till 9 pm, two minutes from the station.
                        </Bubble>
                    </Example>
                </Feature>
            </div>

            <section className="mt-28 rounded-3xl border border-night-line bg-night-soft p-7 sm:p-12">
                <h2 className="max-w-3xl text-3xl font-black tracking-[-0.03em] text-balance sm:text-5xl">Nobody can sell you the first place.</h2>
                <p className="mt-5 max-w-2xl text-lg text-fog">
                    Google ranks by how well you match the search, how close you are and how well known you are, and says{" "}
                    <a href="https://support.google.com/business/answer/7091" target="_blank" rel="noopener" className="text-white underline">
                        there is no way to pay for a better local ranking
                    </a>
                    . So we don&apos;t promise a position. We work on the parts you can change, and you see the map before and after.
                </p>
                <Link href="/pricing" className={`${cta.primary} mt-7`}>
                    See what is in each plan <ArrowRight className="size-5" aria-hidden />
                </Link>
            </section>
        </Site>
    );
}

function Feature({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
    return (
        <section className="grid items-center gap-8 md:grid-cols-2 md:gap-14">
            <div>
                <h2 className="text-3xl font-black leading-tight tracking-[-0.03em] text-balance sm:text-4xl">{title}</h2>
                <p className="mt-4 max-w-lg text-lg text-fog">{text}</p>
            </div>
            {children}
        </section>
    );
}

function Example({ children }: { children: React.ReactNode }) {
    return (
        <div className="mx-auto w-full max-w-md space-y-3">
            {children}
            <p className="text-sm text-fog">Example with made-up data</p>
        </div>
    );
}

function Bubble({ who, mine, children }: { who: string; mine?: boolean; children: React.ReactNode }) {
    return (
        <div className={`w-[90%] rounded-2xl px-5 py-4 ${mine ? "ml-auto bg-[#0b3d2e]" : "bg-night-soft"}`}>
            <p className="text-sm font-semibold text-fog">{who}</p>
            <p className="mt-1">{children}</p>
        </div>
    );
}
