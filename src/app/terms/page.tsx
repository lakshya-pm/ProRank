import type { Metadata } from "next";
import { Legal } from "@/components/legal";
import { EMAIL } from "@/components/site";

export const metadata: Metadata = { title: "Terms of service" };

export default function TermsPage() {
    return (
        <Legal
            title="Terms of service"
            updated="23 December 2026"
            sections={[
                ["What this is", ["These are the terms for using ProRank, run by Provision, Mumbai. By using ProRank you agree to them."]],
                [
                    "What ProRank does",
                    [
                        "ProRank shows where your business appears on Google Maps, and helps with your reviews, your Google profile, your posts and your WhatsApp replies.",
                        "Google decides the order of its results. We do not promise a position, a number of reviews or a number of customers.",
                        "Rank checks show what the lookup service saw at that moment. A real customer can see a slightly different order.",
                    ],
                ],
                ["Your business", ["Add only a business you own or are allowed to represent, and keep its details true. What you upload stays yours."]],
                [
                    "Reviews",
                    [
                        "Ask every customer for a review, not only happy ones. Do not offer anything in return, write reviews for yourself, or use ProRank to do either. Google can remove your reviews or your listing for this.",
                    ],
                ],
                [
                    "AI writing and WhatsApp",
                    [
                        "AI can make mistakes. Check posts and replies before they go out. If you switch on automatic posts, replies or the WhatsApp assistant, you are responsible for what is sent and for keeping your prices and notes right.",
                        "You need a right to message the people you message. WhatsApp's own rules apply too.",
                    ],
                ],
                [
                    "Plans, coins and refunds",
                    [
                        "A paid plan has a setup fee, paid once, and a monthly fee, paid in advance. It does not renew by itself. Coins pay for AI work and extra checks, do not expire and cannot be exchanged for money.",
                        "If there is no measurable improvement in your reviews, reply times or enquiries within the first 30 days, write to us and we refund the first month's fee.",
                        "If a payment went wrong or a paid feature did not work, write to us and we will put it right or refund you.",
                    ],
                ],
                ["Ending", ["You can stop at any time, download your data and delete your account. We may pause an account that breaks these terms, and will tell you why."]],
                [
                    "Responsibility and law",
                    ["ProRank is provided as it is. As far as the law allows, our total responsibility to you is limited to what you paid us in the last 12 months. The laws of India apply."],
                ],
                ["Contact", [EMAIL]],
            ]}
        />
    );
}
