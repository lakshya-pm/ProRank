import type { Metadata } from "next";
import "./globals.css";

const siteUrl = "https://www.prorank.in";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "ProRank.in — AI-Powered Google Business Profile Automation",
    template: "%s | ProRank.in",
  },
  description:
    "Automate your Google Business Profile, Facebook & Instagram. AI-generated posts, auto review replies, GMB health audits & competitor analysis — all from one dashboard. Rank Higher. Do Nothing.",
  keywords: [
    "Google Business Profile automation",
    "GMB automation",
    "local SEO tool",
    "AI social media management",
    "Google Maps ranking",
    "review management",
    "AI marketing platform",
    "ProRank",
    "business profile optimization",
    "local business marketing",
    "Google reviews automation",
    "social media automation India",
  ],
  authors: [{ name: "ProRank.in", url: siteUrl }],
  creator: "ProRank",
  publisher: "ProRank",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: siteUrl,
    siteName: "ProRank.in",
    title: "ProRank.in — Rank Higher. Do Nothing.",
    description:
      "AI-powered Google Business Profile automation. Auto-publish posts, reply to reviews, optimize your profile & beat competitors — 3 platforms, 1 intelligent dashboard.",
    images: [
      {
        url: `${siteUrl}/og-image.png`,
        width: 1200,
        height: 630,
        alt: "ProRank.in — AI-Powered Business Profile Automation",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "ProRank.in — Rank Higher. Do Nothing.",
    description:
      "AI-powered Google Business Profile automation. Auto-publish posts, reply to reviews, optimize your profile & beat competitors.",
    images: [`${siteUrl}/og-image.png`],
  },
  alternates: {
    canonical: siteUrl,
  },
  category: "technology",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <meta name="google-site-verification" content="Fkrsaz_1BHq2eaH4TFHgtfHeZGul69kT-W09jfEZBT0" />
      </head>
      <body className="antialiased min-h-screen">
        {children}
      </body>
    </html>
  );
}

