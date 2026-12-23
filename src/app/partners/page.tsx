import type { Metadata } from "next";
import { Site } from "@/components/site";
import { PartnerForm } from "./form";

export const metadata: Metadata = { title: "Become a partner", description: "Bring ProRank to the businesses in your area." };

export default function PartnersPage() {
    return (
        <Site className="grid gap-10 md:grid-cols-2">
            <div>
                <h1 className="text-4xl font-black tracking-[-0.04em] text-balance sm:text-5xl">Bring ProRank to your area</h1>
                <p className="mt-4 text-lg text-fog">Partners know their local businesses. They show owners where they rank, set them up and look after them.</p>
                <ul className="mt-6 list-disc space-y-2 pl-5">
                    <li>Run a free rank check on your phone while you stand in the shop.</li>
                    <li>Add the business on the spot. The owner signs in later with their own number.</li>
                    <li>See all your businesses on one page.</li>
                    <li>Every business belongs to its owner, never to the partner.</li>
                </ul>
                <p className="mt-6 text-fog">Tell us about your area. We will call you to talk about how it works and what it pays. There is nothing to buy on this page.</p>
            </div>
            <PartnerForm />
        </Site>
    );
}
