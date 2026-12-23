export const APP_PORT = 3100;
export const SERVICES_PORT = 4100;
export const APP = `http://localhost:${APP_PORT}`;
export const SERVICES = `http://localhost:${SERVICES_PORT}`;

/** Made-up values. Nothing here opens a real account. */
export const secrets = {
    JWT_SECRET: "test-only-signing-secret-0123456789abcdef",
    CRON_SECRET: "test-only-cron-secret",
    RAZORPAY_KEY_ID: "rzp_test_example",
    RAZORPAY_KEY_SECRET: "test-only-razorpay-secret",
    RAZORPAY_WEBHOOK_SECRET: "test-only-webhook-secret",
    META_APP_ID: "1",
    META_APP_SECRET: "test-only-meta-secret",
};

export const appEnv = {
    ...secrets,
    NEXT_PUBLIC_APP_URL: APP,
    // The tests use plain http.
    ALLOW_INSECURE_COOKIES: "true",
    FAST2SMS_API_KEY: "test",
    GROQ_API_KEY: "test",
    GEMINI_API_KEY: "test",
    DATAFORSEO_LOGIN: "test",
    DATAFORSEO_PASSWORD: "test",
    FREE_CHECKS_PER_DAY: "1000",
    GOOGLE_CLIENT_ID: "test",
    GOOGLE_CLIENT_SECRET: "test",
    WHATSAPP_PHONE_NUMBER_ID: "1",
    WHATSAPP_ACCESS_TOKEN: "test",
    WHATSAPP_VERIFY_TOKEN: "test-verify",
    FAST2SMS_BASE_URL: `${SERVICES}/sms`,
    GROQ_BASE_URL: `${SERVICES}/groq`,
    GEMINI_BASE_URL: `${SERVICES}/gemini`,
    RAZORPAY_BASE_URL: `${SERVICES}/razorpay`,
    DATAFORSEO_BASE_URL: `${SERVICES}/ranks`,
    GOOGLE_OAUTH_BASE_URL: `${SERVICES}/google`,
    GOOGLE_ACCOUNTS_BASE_URL: `${SERVICES}/google`,
    GOOGLE_INFO_BASE_URL: `${SERVICES}/google`,
    GOOGLE_PERFORMANCE_BASE_URL: `${SERVICES}/google`,
    GOOGLE_BUSINESS_BASE_URL: `${SERVICES}/google`,
    META_GRAPH_BASE_URL: `${SERVICES}/graph`,
    NO_PROXY: "localhost,127.0.0.1",
};
