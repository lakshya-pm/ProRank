import Link from "next/link";

export const metadata = {
    title: "Terms of Service | ProRank",
    description: "ProRank Terms of Service — rules and guidelines for using our platform.",
};

export default function TermsPage() {
    return (
        <div className="min-h-screen bg-surface-dark">
            <div className="max-w-3xl mx-auto px-6 py-16">
                <Link href="/" className="text-brand text-sm hover:underline mb-8 inline-block">← Back to ProRank</Link>

                <h1 className="text-3xl font-bold text-text-primary mb-2">Terms of Service</h1>
                <p className="text-text-muted text-sm mb-10">Last updated: March 13, 2026</p>

                <div className="prose prose-invert max-w-none space-y-8 text-text-secondary text-[15px] leading-relaxed">

                    <section>
                        <h2 className="text-xl font-semibold text-text-primary mb-3">1. Acceptance of Terms</h2>
                        <p>By accessing or using ProRank (&quot;the Platform&quot;), operated by Provision, you agree to be bound by these Terms of Service. If you do not agree to these terms, you may not use the Platform.</p>
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold text-text-primary mb-3">2. Description of Service</h2>
                        <p>ProRank is a business reputation management and growth platform that helps businesses manage their online presence across Google Business Profile, Facebook, and Instagram. Our services include:</p>
                        <ul className="list-disc pl-6 space-y-2">
                            <li>AI-powered business growth consulting and roadmap generation</li>
                            <li>Review management and AI-assisted review responses</li>
                            <li>Social media content creation and scheduling</li>
                            <li>Google Maps ranking optimization</li>
                            <li>Competitor analysis and business health audits</li>
                            <li>Magic QR code generation for review collection</li>
                        </ul>
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold text-text-primary mb-3">3. User Accounts</h2>
                        <p>You must provide accurate and complete information when creating an account. You are responsible for maintaining the confidentiality of your account credentials. You must notify us immediately of any unauthorized use of your account.</p>
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold text-text-primary mb-3">4. Platform Connections</h2>
                        <p>By connecting third-party platforms (Google, Facebook, Instagram) to ProRank, you authorize us to access and manage data on those platforms within the scope of permissions you grant. You represent that you have the authority to connect these accounts and grant us access.</p>
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold text-text-primary mb-3">5. AI-Generated Content</h2>
                        <p>ProRank uses artificial intelligence to generate content suggestions, review responses, and business advice. While we strive for accuracy, AI-generated content is provided as suggestions. You are responsible for reviewing and approving any content before it is published on your behalf.</p>
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold text-text-primary mb-3">6. Coins &amp; Credits</h2>
                        <p>ProRank operates a coin-based credit system for certain features. Coins are non-refundable, non-transferable, and have no monetary value outside the Platform. We reserve the right to modify the coin pricing and feature costs at any time.</p>
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold text-text-primary mb-3">7. Acceptable Use</h2>
                        <p>You agree not to:</p>
                        <ul className="list-disc pl-6 space-y-2">
                            <li>Use the Platform for any unlawful purpose</li>
                            <li>Post fake reviews or misleading content</li>
                            <li>Attempt to manipulate rankings through fraudulent means</li>
                            <li>Interfere with the Platform&apos;s operation or security</li>
                            <li>Access another user&apos;s account without authorization</li>
                            <li>Use the Platform to spam or harass others</li>
                        </ul>
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold text-text-primary mb-3">8. Intellectual Property</h2>
                        <p>The Platform, including its design, features, and technology, is owned by Provision. You retain ownership of your business data. Content generated by our AI tools for your use is licensed to you for your business purposes.</p>
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold text-text-primary mb-3">9. Limitation of Liability</h2>
                        <p>ProRank is provided &quot;as is&quot; without warranties of any kind. We are not liable for any indirect, incidental, or consequential damages arising from your use of the Platform. Our total liability shall not exceed the amount you paid us in the preceding 12 months.</p>
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold text-text-primary mb-3">10. Termination</h2>
                        <p>We may suspend or terminate your account at our discretion if you violate these terms. You may delete your account at any time. Upon termination, your right to use the Platform ceases immediately.</p>
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold text-text-primary mb-3">11. Changes to Terms</h2>
                        <p>We reserve the right to modify these Terms at any time. We will notify you of material changes by posting the updated terms on this page. Your continued use of the Platform constitutes acceptance of the updated terms.</p>
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold text-text-primary mb-3">12. Governing Law</h2>
                        <p>These Terms shall be governed by the laws of India. Any disputes shall be resolved in the courts of competent jurisdiction in India.</p>
                    </section>

                    <section>
                        <h2 className="text-xl font-semibold text-text-primary mb-3">13. Contact</h2>
                        <p>For questions about these Terms, contact us at:</p>
                        <p className="text-text-primary font-medium">Provision<br />Email: <a href="mailto:support@prorank.in" className="text-brand hover:underline">support@prorank.in</a><br />Website: <a href="https://www.prorank.in" className="text-brand hover:underline">www.prorank.in</a></p>
                    </section>
                </div>
            </div>
        </div>
    );
}
