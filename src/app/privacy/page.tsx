import Link from "next/link";

export const metadata = {
    title: "Privacy Policy | ProRank",
    description: "ProRank Privacy Policy — how we collect, use, and protect your data.",
};

export default function PrivacyPage() {
    return (
        <div className="min-h-screen bg-surface-dark">
            <div className="max-w-3xl mx-auto px-6 py-16">
                <Link href="/" className="text-brand text-sm hover:underline mb-8 inline-block">← Back to ProRank</Link>

                <h1 className="text-3xl font-bold text-text-primary mb-2">Privacy Policy</h1>
                <p className="text-text-muted text-sm mb-10">Last updated: March 13, 2026</p>

                <div className="prose prose-invert max-w-none space-y-8 text-text-secondary text-[15px] leading-relaxed">

                    <section>
                        <h2 className="text-xl font-semibold text-text-primary mb-3">1. Introduction</h2>
                        <p>ProRank (&quot;we,&quot; &quot;our,&quot; or &quot;us&quot;) is a business reputation management platform operated by Provision. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our platform at www.prorank.in and related services.</p>
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold text-text-primary mb-3">2. Information We Collect</h2>
                        <p><strong className="text-text-primary">Account Information:</strong> When you register, we collect your name, email address, and/or phone number for authentication purposes.</p>
                        <p><strong className="text-text-primary">Platform Data:</strong> When you connect third-party platforms (Google Business Profile, Facebook, Instagram), we access and store data such as business reviews, posts, ratings, and profile information through their official APIs. We only access data that you explicitly authorize.</p>
                        <p><strong className="text-text-primary">Usage Data:</strong> We collect information about how you interact with ProRank, including pages visited, features used, and actions taken.</p>
                        <p><strong className="text-text-primary">AI Interactions:</strong> Messages you send to our AI Growth Engine are stored to provide personalized business advice and maintain conversation context.</p>
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold text-text-primary mb-3">3. How We Use Your Information</h2>
                        <ul className="list-disc pl-6 space-y-2">
                            <li>To provide, operate, and maintain ProRank&apos;s services</li>
                            <li>To analyze your business presence and generate growth roadmaps</li>
                            <li>To create and publish social media content on your behalf (only with your explicit approval)</li>
                            <li>To manage and respond to customer reviews</li>
                            <li>To send you service-related communications, reports, and notifications</li>
                            <li>To improve and personalize your experience</li>
                        </ul>
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold text-text-primary mb-3">4. Third-Party Platform Access</h2>
                        <p>When you connect Google Business Profile, Facebook, or Instagram, we use OAuth 2.0 for secure authorization. We request only the permissions necessary to provide our services. You can disconnect any platform at any time from your dashboard settings, which will revoke our access.</p>
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold text-text-primary mb-3">5. Data Sharing</h2>
                        <p>We do not sell, trade, or rent your personal information to third parties. We may share data with:</p>
                        <ul className="list-disc pl-6 space-y-2">
                            <li><strong className="text-text-primary">Service Providers:</strong> Third-party services that help us operate our platform (hosting, email delivery, AI processing)</li>
                            <li><strong className="text-text-primary">Legal Requirements:</strong> When required by law or to protect our rights</li>
                        </ul>
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold text-text-primary mb-3">6. Data Security</h2>
                        <p>We implement industry-standard security measures including encryption in transit (HTTPS/TLS), secure token storage, and access controls. However, no method of transmission over the Internet is 100% secure.</p>
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold text-text-primary mb-3">7. Data Retention &amp; Deletion</h2>
                        <p>We retain your data for as long as your account is active. You may request deletion of your account and all associated data by contacting us at <a href="mailto:support@prorank.in" className="text-brand hover:underline">support@prorank.in</a>. Upon request, we will delete your data within 30 days, except where retention is required by law.</p>
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold text-text-primary mb-3">8. Your Rights</h2>
                        <p>You have the right to:</p>
                        <ul className="list-disc pl-6 space-y-2">
                            <li>Access the personal data we hold about you</li>
                            <li>Request correction of inaccurate data</li>
                            <li>Request deletion of your data</li>
                            <li>Disconnect third-party platforms at any time</li>
                            <li>Opt out of non-essential communications</li>
                        </ul>
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold text-text-primary mb-3">9. Cookies</h2>
                        <p>We use essential cookies for authentication and session management. We do not use third-party tracking cookies.</p>
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold text-text-primary mb-3">10. Changes to This Policy</h2>
                        <p>We may update this Privacy Policy from time to time. We will notify you of any material changes by posting the new policy on this page and updating the &quot;Last updated&quot; date.</p>
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold text-text-primary mb-3">11. Contact Us</h2>
                        <p>If you have questions about this Privacy Policy, contact us at:</p>
                        <p className="text-text-primary font-medium">Provision<br />Email: <a href="mailto:support@prorank.in" className="text-brand hover:underline">support@prorank.in</a><br />Website: <a href="https://www.prorank.in" className="text-brand hover:underline">www.prorank.in</a></p>
                    </section>
                </div>
            </div>
        </div>
    );
}
