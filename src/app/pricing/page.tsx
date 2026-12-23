import type { Metadata } from "next";
import { Check } from "lucide-react";
import { SiteFooter, SiteHeader } from "@/components/site";
import { Card, LinkButton } from "@/components/ui";
import { COIN_COSTS, PLANS, WELCOME_COINS } from "@/lib/plans";
import { rupees } from "@/lib/utils";

export const metadata: Metadata = { title: "Pricing", description: "Listing your shop is free. Paid plans add autopilot and more products." };

export default function PricingPage() {
    return (
        <>
            <SiteHeader />
            <main className="mx-auto max-w-6xl px-4 py-12">
                <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Start free. Pay when it helps.</h1>
                <p className="mt-2 max-w-2xl text-lg text-body">No commission on your sales and no setup fee. Stop any time.</p>
                <div className="mt-8 grid items-start gap-4 md:grid-cols-3">
                    {Object.entries(PLANS).map(([id, plan]) => (
                        <Card key={id} className={id === "shop" ? "border-2 border-brand" : ""}>
                            <h2 className="text-xl font-bold">{plan.name}</h2>
                            <p className="mt-2">
                                <span className="text-4xl font-bold">{rupees(plan.monthly)}</span> <span className="text-body">a month</span>
                            </p>
                            <p className="min-h-7 text-body">{plan.yearly > 0 && `or ${rupees(plan.yearly)} for a year`}</p>
                            <ul className="my-5 space-y-2">
                                {plan.features.map((f) => (
                                    <li key={f} className="flex gap-2">
                                        <Check className="mt-1 size-5 shrink-0 text-brand" aria-hidden /> {f}
                                    </li>
                                ))}
                            </ul>
                            <LinkButton href="/login" look={id === "shop" ? "primary" : "plain"} className="w-full">
                                {plan.monthly === 0 ? "Add your shop" : `Choose ${plan.name}`}
                            </LinkButton>
                        </Card>
                    ))}
                </div>
                <h2 className="mt-12 text-2xl font-bold">What are coins?</h2>
                <p className="mt-2 max-w-2xl text-body">
                    Coins pay for work done by AI. Writing a post costs {COIN_COSTS.CAPTION} coins, a review reply {COIN_COSTS.REPLY} and a picture{" "}
                    {COIN_COSTS.IMAGE}. Every new account starts with {WELCOME_COINS}. If the AI fails, you get the coins back.
                </p>
            </main>
            <SiteFooter />
        </>
    );
}
