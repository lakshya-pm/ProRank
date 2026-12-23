/** Every outside address the app calls, in one place. Tests point these at a local stand-in. */
const url = (name: string, fallback: string) => (process.env[name] || fallback).replace(/\/$/, "");

export const endpoints = {
    groq: () => url("GROQ_BASE_URL", "https://api.groq.com/openai/v1"),
    gemini: () => url("GEMINI_BASE_URL", "https://generativelanguage.googleapis.com/v1beta"),
    razorpay: () => url("RAZORPAY_BASE_URL", "https://api.razorpay.com/v1"),
    dataforseo: () => url("DATAFORSEO_BASE_URL", "https://api.dataforseo.com/v3"),
    googleOauth: () => url("GOOGLE_OAUTH_BASE_URL", "https://oauth2.googleapis.com"),
    googleAccounts: () => url("GOOGLE_ACCOUNTS_BASE_URL", "https://mybusinessaccountmanagement.googleapis.com/v1"),
    googleInfo: () => url("GOOGLE_INFO_BASE_URL", "https://mybusinessbusinessinformation.googleapis.com/v1"),
    googlePerformance: () => url("GOOGLE_PERFORMANCE_BASE_URL", "https://businessprofileperformance.googleapis.com/v1"),
    googleBusiness: () => url("GOOGLE_BUSINESS_BASE_URL", "https://mybusiness.googleapis.com/v4"),
    graph: () => url("META_GRAPH_BASE_URL", "https://graph.facebook.com/v26.0"),
    fast2sms: () => url("FAST2SMS_BASE_URL", "https://www.fast2sms.com"),
    cloudinary: () => url("CLOUDINARY_BASE_URL", "https://api.cloudinary.com/v1_1"),
};

export const isProd = () => process.env.NODE_ENV === "production";

export const appUrl = () => url("NEXT_PUBLIC_APP_URL", "http://localhost:3000").trim();

/** Whether each optional service has its keys. The UI uses this to say what is not set up yet. */
export const configured = {
    ai: () => !!process.env.GROQ_API_KEY,
    images: () => !!process.env.GEMINI_API_KEY,
    ranks: () => !!process.env.DATAFORSEO_LOGIN && !!process.env.DATAFORSEO_PASSWORD,
    payments: () => !!process.env.RAZORPAY_KEY_ID && !!process.env.RAZORPAY_KEY_SECRET,
    google: () => !!process.env.GOOGLE_CLIENT_ID && !!process.env.GOOGLE_CLIENT_SECRET,
    meta: () => !!process.env.META_APP_ID && !!process.env.META_APP_SECRET,
    whatsapp: () => !!process.env.WHATSAPP_ACCESS_TOKEN && !!process.env.META_APP_SECRET,
    sms: () => !!process.env.FAST2SMS_API_KEY,
    email: () => !!process.env.SMTP_PASS,
    cloudinary: () =>
        !!process.env.CLOUDINARY_CLOUD_NAME && !!process.env.CLOUDINARY_API_KEY && !!process.env.CLOUDINARY_API_SECRET,
};

/** The signing secret. The app refuses to run in production without a real one. */
export function jwtSecret(): string {
    const secret = process.env.JWT_SECRET || "";
    if (secret.length >= 32) return secret;
    if (isProd()) throw new Error("JWT_SECRET must be set to at least 32 characters");
    return secret || "development-only-secret-do-not-use-in-production";
}
