import type { Metadata } from "next";
import { Legal } from "@/components/legal";

export const metadata: Metadata = { title: "Privacy policy" };

export default function PrivacyPage() {
    return (
        <Legal
            title="Privacy policy"
            updated="23 December 2026"
            sections={[
                ["Who we are", ["ProRank is run by Provision. For anything about your data, write to support@prorank.in."]],
                [
                    "If you have a shop on ProRank",
                    [
                        "We keep the mobile number or email you sign in with, your name if you give it, and what you put on your shop page. Your shop page is public, including the WhatsApp and phone numbers you add to it.",
                        "If you connect Google, Facebook or Instagram, we store the access they give us in encrypted form, together with your listing details, reviews and the posts you publish through us. We use it only to do what you ask. You can disconnect at any time, and we then delete that access and the reviews.",
                        "What you ask the assistant is saved so that you can see the conversation.",
                    ],
                ],
                [
                    "If you visit a shop page or scan a QR code",
                    [
                        "We count views and taps as daily totals for the shop. We do not record who you are. To stop the same visit being counted again and again, we use your internet address for up to two days and then delete it.",
                        "If you send the shop a message, the shop can see it with the name and number you add. We also count the words people search for in a market, without linking them to anyone.",
                    ],
                ],
                [
                    "Who else handles data",
                    [
                        "We use other companies to host the site, send login codes, take payments and write text with AI. The AI gets your shop's public details, the topic you type and the text of reviews. It does not get your customers' phone numbers.",
                        "We do not sell personal data.",
                    ],
                ],
                ["Cookies", ["We use one cookie to keep you signed in, one to remember which shop you are working on, and a short-lived one while you connect an account. There are no advertising cookies."]],
                [
                    "Your choices",
                    [
                        "You can change your details, disconnect accounts and delete your account yourself in your dashboard. Deleting removes your shops, products, photos, messages and connected accounts at once. We keep payment records for as long as Indian tax law requires.",
                        "A customer who wants a message removed can write to support@prorank.in.",
                    ],
                ],
                ["Changes", ["If we change this policy in a way that matters, we will say so on this page."]],
            ]}
        />
    );
}
