import type { Metadata, Viewport } from "next";
import "@fontsource/mukta/400.css";
import "@fontsource/mukta/500.css";
import "@fontsource/mukta/700.css";
import "@fontsource/yatra-one/400.css";
import "./globals.css";
import { appUrl } from "@/lib/env";

export const metadata: Metadata = {
    metadataBase: new URL(appUrl()),
    title: { default: "ProRank: find shops in India's markets", template: "%s | ProRank" },
    description:
        "Find shops in India's big markets by what they sell. For shopkeepers: your own page, WhatsApp enquiries, a Google review QR and posts written for you.",
    openGraph: { type: "website", locale: "en_IN", siteName: "ProRank" },
    verification: { google: "Fkrsaz_1BHq2eaH4TFHgtfHeZGul69kT-W09jfEZBT0" },
};

export const viewport: Viewport = { themeColor: "#0b6b4f" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en">
            <body>{children}</body>
        </html>
    );
}
