import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "@/components/site";
import { PartnerForm } from "./form";

export const metadata: Metadata = { title: "Become a partner", description: "Bring shops in your local market onto ProRank." };

export default function PartnersPage() {
    return (
        <>
            <SiteHeader />
            <main className="mx-auto grid max-w-5xl gap-10 px-4 py-12 md:grid-cols-2">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Bring your market online with us</h1>
                    <p className="mt-3 text-lg text-body">
                        Partners know a market well. They visit shops, set up their pages and keep them up to date.
                    </p>
                    <ul className="mt-6 list-disc space-y-2 pl-5">
                        <li>Add a shop on the spot from your phone. The shopkeeper signs in later with their own number.</li>
                        <li>Look after all your shops from one place.</li>
                        <li>Every shop belongs to its shopkeeper, never to the partner.</li>
                    </ul>
                    <p className="mt-6 text-body">
                        Tell us about your market. We will call you to talk about how it works and what it pays. There is nothing to buy on this page.
                    </p>
                </div>
                <PartnerForm />
            </main>
            <SiteFooter />
        </>
    );
}
