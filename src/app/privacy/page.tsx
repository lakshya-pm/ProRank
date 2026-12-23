import type { Metadata } from "next";
import { Legal } from "@/components/legal";
import { EMAIL } from "@/components/site";

export const metadata: Metadata = { title: "Privacy policy" };

export default function PrivacyPage() {
    return (
        <Legal
            title="Privacy policy"
            updated="23 December 2026"
            sections={[
                ["Who we are", [`ProRank is run by Provision, Mumbai. For anything about your data, write to ${EMAIL}.`]],
                [
                    "If your business uses ProRank",
                    [
                        "We keep the mobile number or email you sign in with, your name if you give it, your business details, your catalogue and what you ask the assistant.",
                        "To show rankings, we look up public Google Maps results around your business through a company called DataForSEO. It gets the search words and the places to search from, not your name or number.",
                        "If you connect Google, Facebook or Instagram, we store the access they give us in encrypted form and use it only to do what you ask. Google reviews are refreshed often and never kept for more than 30 days. Google's counts of calls and views are shown to you and not stored. When you disconnect, we delete that access and the reviews at once.",
                    ],
                ],
                [
                    "If you write to a business on WhatsApp",
                    [
                        "When a business uses our assistant, we receive your WhatsApp number, the name on your profile and your messages, and keep them for that business so it can answer you. An AI service reads the message to write the answer. We do not use it for anything else.",
                        "To have a chat deleted, ask the business or write to us.",
                    ],
                ],
                [
                    "If you scan a business's QR code",
                    [
                        "We count scans and taps as daily totals. We do not record who you are. To stop the same visit being counted again and again, we keep a scrambled form of your internet address for up to two days and then delete it.",
                        "If you leave a private note, only that business can read it, with the name and number you add.",
                    ],
                ],
                ["Free check on our home page", ["We look up the public listing you name. We save nothing unless you sign up and choose to track it."]],
                [
                    "Who else handles data",
                    ["We use other companies to host the site, send login codes and email, take payments, deliver WhatsApp messages and write text with AI. We do not sell personal data."],
                ],
                ["Cookies", ["One cookie keeps you signed in, one remembers which business you are working on, and a short-lived one is used while you connect an account. There are no advertising cookies."]],
                [
                    "Your choices",
                    [
                        "In your dashboard you can change your details, disconnect accounts, download all your data and delete your account. Deleting removes your businesses, chats, photos and connected accounts at once. We keep payment records for as long as Indian tax law requires.",
                    ],
                ],
                ["Changes", ["If we change this policy in a way that matters, we will say so on this page."]],
            ]}
        />
    );
}
