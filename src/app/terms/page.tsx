import type { Metadata } from "next";
import { Legal } from "@/components/legal";
import { COIN_COSTS } from "@/lib/plans";

export const metadata: Metadata = { title: "Terms of service" };

export default function TermsPage() {
    return (
        <Legal
            title="Terms of service"
            updated="23 December 2026"
            sections={[
                ["What this is", ["These are the terms for using ProRank, run by Provision. By using ProRank you agree to them."]],
                [
                    "What ProRank does",
                    [
                        "ProRank lists shops by market, gives each shop a page, and helps shopkeepers get reviews, write posts and see how many people contacted them.",
                        "We do not sell the goods on shop pages. A sale is between the buyer and the shop, and the shop is responsible for its prices, stock and quality.",
                        "We do not promise a position on Google, a number of reviews or a number of customers.",
                    ],
                ],
                [
                    "Your shop page",
                    [
                        "List only a shop you own or are allowed to represent, and keep its details true. We check each shop before it goes live and may take a page down if it is false, illegal or misleading.",
                        "What you upload stays yours. You let us show it on ProRank and on the accounts you connect.",
                    ],
                ],
                [
                    "Reviews",
                    [
                        "Ask every customer for a review, not only happy ones. Do not offer anything in return, write reviews for yourself, or use ProRank to do either. Google can remove your reviews or your listing for this.",
                    ],
                ],
                [
                    "AI writing",
                    ["AI can make mistakes. Check posts and replies before they go out. If you switch on automatic posting or replies, you are responsible for what is sent."],
                ],
                [
                    "Plans, coins and refunds",
                    [
                        "Plans are paid in advance for one month or one year, and do not renew by themselves. Coins pay for AI work, for example " +
                            COIN_COSTS.CAPTION +
                            " for a post. Coins cannot be exchanged for money.",
                        "If a payment went wrong or a paid feature did not work, write to support@prorank.in within 7 days and we will put it right or refund you.",
                    ],
                ],
                ["Ending", ["You can delete your account at any time. We may pause an account that breaks these terms, and will tell you why."]],
                [
                    "Responsibility and law",
                    [
                        "ProRank is provided as it is. As far as the law allows, our total responsibility to you is limited to what you paid us in the last 12 months. The laws of India apply.",
                    ],
                ],
                ["Contact", ["support@prorank.in"]],
            ]}
        />
    );
}
