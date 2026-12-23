import type { NextConfig } from "next";

const dev = process.env.NODE_ENV === "development";

// Razorpay's checkout is the only outside script.
const csp = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline' https://*.razorpay.com${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://res.cloudinary.com https://*.razorpay.com",
    "font-src 'self' data:",
    "connect-src 'self' https://*.razorpay.com",
    "frame-src https://*.razorpay.com",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
].join("; ");

const nextConfig: NextConfig = {
    reactCompiler: true,
    poweredByHeader: false,
    async headers() {
        return [
            {
                source: "/:path*",
                headers: [
                    { key: "Content-Security-Policy", value: csp },
                    { key: "X-Content-Type-Options", value: "nosniff" },
                    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
                    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
                    { key: "Strict-Transport-Security", value: "max-age=31536000" },
                ],
            },
        ];
    },
    // Addresses from the first version of the app.
    async redirects() {
        const moved: [string, string][] = [
            ["/franchise", "/partners"],
            ["/dashboard/analytics", "/dashboard/numbers"],
            ["/dashboard/clients", "/dashboard/partner"],
            ["/dashboard/competitors", "/dashboard/nearby"],
            ["/dashboard/gmb-health", "/dashboard"],
            ["/dashboard/growth", "/dashboard"],
            ["/dashboard/keywords", "/dashboard/numbers"],
            ["/dashboard/locations", "/dashboard/google"],
            ["/dashboard/magic-qr", "/dashboard/poster"],
            ["/dashboard/settings", "/dashboard/account"],
            ["/dashboard/wallet", "/dashboard/billing"],
        ];
        return moved.map(([source, destination]) => ({ source, destination, permanent: false }));
    },
};

export default nextConfig;
