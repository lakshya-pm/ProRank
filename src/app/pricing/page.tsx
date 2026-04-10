import Link from "next/link";
import {
    TrendingUp,
    Check,
    Star,
    Zap,
    Crown,
    Sparkles,
    Users,
} from "lucide-react";
import { cn } from "@/lib/utils";

const plans = [
    {
        name: "Starter",
        price: { monthly: 2999, yearly: 29990 },
        icon: Zap,
        features: [
            "10 AI Posts/month",
            "50 AI Review Replies",
            "1 Magic QR Code",
            "GMB Health Audit",
            "Basic Analytics",
            "Email Support",
        ],
        popular: false,
        gradient: "from-brand/20 to-brand/5",
        border: "border-brand/20",
    },
    {
        name: "Growth",
        price: { monthly: 4999, yearly: 49990 },
        icon: Star,
        features: [
            "25 AI Posts/month",
            "Unlimited AI Replies",
            "5 Magic QR Codes",
            "GMB Health + PDF Export",
            "Competitor Analysis",
            "Advanced Analytics",
            "Content Calendar",
            "Priority Support",
        ],
        popular: true,
        gradient: "from-accent/20 to-accent/5",
        border: "border-accent/30",
    },
    {
        name: "Pro",
        price: { monthly: 9999, yearly: 99990 },
        icon: Crown,
        features: [
            "Unlimited AI Posts",
            "Unlimited AI Replies",
            "Unlimited Magic QR",
            "Full GMB Health Suite",
            "Competitor Analysis",
            "Content Calendar + Bulk",
            "Multi-location Support",
            "Dedicated Account Manager",
            "White-label Reports",
        ],
        popular: false,
        gradient: "from-emerald-500/20 to-emerald-500/5",
        border: "border-emerald-200",
    },
];

export default function PricingPage() {
    return (
        <div className="min-h-screen bg-surface-dark">
            {/* Navbar */}
            <nav className="fixed top-0 left-0 right-0 z-50 bg-white/90 backdrop-blur-xl border-b border-gray-100 shadow-sm">
                <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
                    <Link href="/" className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center">
                            <TrendingUp className="w-5 h-5 text-white" />
                        </div>
                        <span className="text-xl font-bold text-text-primary tracking-tight">Pro<span className="text-brand">Rank</span><span className="text-text-muted font-semibold">.in</span></span>
                    </Link>

                    <div className="hidden md:flex items-center gap-8">
                        <Link href="/#features" className="text-sm text-text-secondary hover:text-text-primary transition-colors">
                            Features
                        </Link>
                        <Link href="/pricing" className="text-sm text-brand font-medium transition-colors">
                            Pricing
                        </Link>
                        <Link href="/#how-it-works" className="text-sm text-text-secondary hover:text-text-primary transition-colors">
                            How It Works
                        </Link>
                        <Link href="/franchise" className="text-sm text-accent font-medium hover:text-accent-light transition-colors flex items-center gap-1">
                            <Users className="w-3.5 h-3.5" />
                            Franchise
                        </Link>
                    </div>

                    <div className="flex items-center gap-3">
                        <Link href="/login" className="text-sm text-text-secondary hover:text-text-primary px-4 py-2 transition-colors">Login</Link>
                        <Link href="/login" className="text-sm font-medium bg-brand hover:bg-brand-deep text-white px-5 py-2.5 rounded-lg transition-all">
                            Start Free
                        </Link>
                    </div>
                </div>
            </nav>

            <section className="pt-32 pb-24 px-6">
                <div className="max-w-6xl mx-auto">
                    <div className="text-center mb-16">
                        <h1 className="text-4xl md:text-6xl font-bold mb-4">
                            Simple <span className="gradient-text">Pricing</span>
                        </h1>
                        <p className="text-text-secondary text-lg max-w-xl mx-auto">
                            Choose the plan that fits your business. All plans include AI-powered features.
                        </p>
                    </div>

                    <div className="grid md:grid-cols-3 gap-6 stagger-children">
                        {plans.map((plan) => (
                            <div
                                key={plan.name}
                                className={cn(
                                    "relative glass rounded-2xl p-8 border-2 transition-all hover:-translate-y-1",
                                    plan.popular ? plan.border : "border-transparent"
                                )}
                            >
                                {plan.popular && (
                                    <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                                        <span className="bg-accent text-white text-xs font-semibold px-4 py-1 rounded-full">
                                            Most Popular
                                        </span>
                                    </div>
                                )}

                                <div className={cn("w-12 h-12 rounded-xl bg-gradient-to-br flex items-center justify-center mb-4", plan.gradient)}>
                                    <plan.icon className="w-6 h-6 text-text-primary" />
                                </div>

                                <h3 className="text-xl font-bold text-text-primary mb-1">{plan.name}</h3>

                                <div className="mb-6">
                                    <span className="text-4xl font-bold text-text-primary">₹{plan.price.monthly.toLocaleString()}</span>
                                    <span className="text-text-muted text-sm">/month</span>
                                    <div className="text-xs text-text-muted mt-1">
                                        or ₹{plan.price.yearly.toLocaleString()}/year (save 17%)
                                    </div>
                                </div>

                                <ul className="space-y-3 mb-8">
                                    {plan.features.map((f) => (
                                        <li key={f} className="flex items-start gap-2 text-sm">
                                            <Check className="w-4 h-4 text-accent mt-0.5 shrink-0" />
                                            <span className="text-text-secondary">{f}</span>
                                        </li>
                                    ))}
                                </ul>

                                <Link
                                    href="/login"
                                    className={cn(
                                        "block text-center font-semibold py-3 rounded-xl transition-all",
                                        plan.popular
                                            ? "bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-200"
                                            : "glass border border-border-default text-text-primary hover:bg-surface-hover"
                                    )}
                                >
                                    Get Started
                                </Link>
                            </div>
                        ))}
                    </div>

                    {/* Franchise CTA */}
                    <div className="mt-16 text-center glass rounded-2xl p-8 border border-accent/20">
                        <h3 className="text-2xl font-bold text-text-primary mb-2">
                            Want to Start Your Own AI Marketing Agency?
                        </h3>
                        <p className="text-text-secondary mb-6 max-w-lg mx-auto">
                            Get a franchise license for just ₹1 Lakh (early bird). Manage multiple clients and earn 70% of every subscription.
                        </p>
                        <Link
                            href="/franchise"
                            className="inline-flex items-center gap-2 bg-accent hover:bg-emerald-600 text-white font-semibold px-8 py-3 rounded-xl transition-all"
                        >
                            <Users className="w-5 h-5" />
                            Learn About Franchise
                        </Link>
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer className="border-t border-border-subtle py-8 px-6 text-center">
                <p className="text-text-muted text-sm">© 2026 ProRank. A product by Provision. All rights reserved.</p>
            </footer>
        </div>
    );
}
