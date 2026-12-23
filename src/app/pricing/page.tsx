import type { Metadata } from "next";
import Link from "next/link";
import { Check } from "lucide-react";
import { CALL, cta, Site } from "@/components/site";
import { COIN_COSTS, COIN_PACKS, money, PLANS, WELCOME_COINS, type Currency, type PlanId } from "@/lib/plans";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Pricing", description: "Start with a free rank map. Paid plans add reviews, WhatsApp, Maps and social on autopilot." };

export default async function PricingPage({ searchParams }: { searchParams: Promise<{ for?: string }> }) {
    const currency: Currency = (await searchParams).for === "global" ? "USD" : "INR";
    const tab = (value: Currency, href: string, label: string) => (
        <Link href={href} aria-current={currency === value ? "page" : undefined} className={cn("grid min-h-11 place-items-center rounded-full px-5 font-bold", currency === value ? "bg-white text-night" : "text-fog hover:text-white")}>
            {label}
        </Link>
    );
    return (
        <Site>
            <h1 className="max-w-3xl text-4xl font-black tracking-[-0.04em] text-balance sm:text-6xl">Start free. Month to month after that.</h1>
            <div className="mt-8 flex w-fit rounded-full border border-night-line p-1">
                {tab("INR", "/pricing", "India")}
                {tab("USD", "/pricing?for=global", "Other countries")}
            </div>
            <div className="mt-8 grid items-stretch gap-4 md:grid-cols-2 xl:grid-cols-4">
                {(Object.keys(PLANS) as PlanId[]).map((id) => {
                    const plan = PLANS[id];
                    const price = plan.price?.[currency];
                    return (
                        <section key={id} className={cn("flex flex-col rounded-2xl border p-6", id === "full" ? "border-mint bg-[#0c231b]" : "border-night-line bg-night-soft")}>
                            <h2 className="text-xl font-bold">{plan.name}</h2>
                            <p className="text-fog xl:min-h-12">{plan.tagline}</p>
                            <p className="mt-5 text-3xl font-black tracking-tight">
                                {price ? money(price.monthly, currency) : id === "free" ? money(0, currency) : "Let's talk"}
                                {price && <span className="text-base font-medium tracking-normal text-fog"> a month</span>}
                            </p>
                            <p className="min-h-6 text-fog">{price ? `and ${money(price.setup, currency)} once for setup` : ""}</p>
                            <ul className="my-6 flex-1 space-y-2.5">
                                {plan.features.map((f) => (
                                    <li key={f} className="flex gap-2 leading-snug">
                                        <Check className="mt-0.5 size-5 shrink-0 text-mint" aria-hidden /> {f}
                                    </li>
                                ))}
                            </ul>
                            {id === "enterprise" ? (
                                <a href={CALL} target="_blank" rel="noopener" className={cta.outline}>
                                    Book a call
                                </a>
                            ) : (
                                <Link href="/login" className={cn(id === "full" ? cta.primary : cta.outline, "px-3")}>
                                    {id === "free" ? "Start free" : `Choose ${plan.name}`}
                                </Link>
                            )}
                        </section>
                    );
                })}
            </div>
            <dl className="mt-16 grid max-w-5xl gap-x-12 gap-y-8 md:grid-cols-2">
                {[
                    ["What does setup include?", "We link your Google listing, choose your searches with you, fill your catalogue, connect your WhatsApp number and social pages, and prepare your QR poster."],
                    ["Can I stop?", "Yes. You pay for a month at a time and nothing renews by itself. You can download all your data before you go."],
                    ["Is there a guarantee?", "If your reviews, reply times or enquiries show no measurable improvement in the first 30 days, we refund the first month's fee. We cannot guarantee a position on Google. Nobody can."],
                    [
                        "What are coins?",
                        `They pay for AI writing and extra checks: ${COIN_COSTS.CAPTION} for a post, ${COIN_COSTS.REPLY} for a review reply, ${COIN_COSTS.RANK} for an extra rank map, ${COIN_COSTS.IMAGE} for a picture. New accounts start with ${WELCOME_COINS}, and paid plans add more every month. ${COIN_PACKS[0].coins} more cost ${money(COIN_PACKS[0][currency], currency)}.`,
                    ],
                ].map(([q, a]) => (
                    <div key={q}>
                        <dt className="text-lg font-bold">{q}</dt>
                        <dd className="mt-1 text-fog">{a}</dd>
                    </div>
                ))}
            </dl>
        </Site>
    );
}
