import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter/index.css";
import "@fontsource/mukta/400.css";
import "@fontsource/mukta/700.css";
import "./globals.css";
import { appUrl } from "@/lib/env";

export const metadata: Metadata = {
    metadataBase: new URL(appUrl()),
    title: { default: "ProRank: your business, higher on Google Maps", template: "%s | ProRank" },
    description:
        "See where your business shows up on Google Maps across your area, and do the work that moves it up: reviews, posts, profile and WhatsApp.",
    openGraph: { type: "website", locale: "en_IN", siteName: "ProRank" },
    verification: { google: "Fkrsaz_1BHq2eaH4TFHgtfHeZGul69kT-W09jfEZBT0" },
};

export const viewport: Viewport = { themeColor: "#0d1110" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en">
            <body>{children}</body>
        </html>
    );
}
