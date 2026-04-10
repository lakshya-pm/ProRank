"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
    Sparkles,
    Bot,
    TrendingUp,
    QrCode,
    Star,
    Shield,
    Users,
    Zap,
    ArrowRight,
    CheckCircle2,
    X,
    Calculator,
    Trophy,
    Clock,
    Phone,
    Mail,
    MapPin,
    ChevronDown,
    BarChart3,
    MessageSquare,
    Globe,
    Loader2,
    IndianRupee,
} from "lucide-react";

/* ──────────────────── COUNTDOWN TIMER ──────────────────── */
function CountdownTimer() {
    const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, mins: 0, secs: 0 });

    useEffect(() => {
        const target = new Date("2026-03-31T23:59:59+05:30").getTime();
        const tick = () => {
            const diff = Math.max(0, target - Date.now());
            setTimeLeft({
                days: Math.floor(diff / 86400000),
                hours: Math.floor((diff % 86400000) / 3600000),
                mins: Math.floor((diff % 3600000) / 60000),
                secs: Math.floor((diff % 60000) / 1000),
            });
        };
        tick();
        const id = setInterval(tick, 1000);
        return () => clearInterval(id);
    }, []);

    return (
        <div className="flex gap-3 justify-center">
            {[
                { v: timeLeft.days, l: "Days" },
                { v: timeLeft.hours, l: "Hours" },
                { v: timeLeft.mins, l: "Mins" },
                { v: timeLeft.secs, l: "Secs" },
            ].map((t) => (
                <div key={t.l} className="flex flex-col items-center">
                    <span className="text-3xl md:text-4xl font-black text-gray-900 tabular-nums bg-white border border-gray-200 rounded-xl w-16 h-16 md:w-20 md:h-20 flex items-center justify-center shadow-sm">
                        {String(t.v).padStart(2, "0")}
                    </span>
                    <span className="text-[11px] text-gray-500 mt-1.5 uppercase tracking-wider font-medium">{t.l}</span>
                </div>
            ))}
        </div>
    );
}

/* ──────────────────── ROI CALCULATOR ──────────────────── */
function ROICalculator() {
    const [clients, setClients] = useState(10);
    const [retainer, setRetainer] = useState(5000);
    const cost = 100000;
    const monthlyRevenue = clients * retainer;
    const monthlyProfit = monthlyRevenue * 0.9;
    const yearlyRevenue = monthlyRevenue * 12;
    const yearlyProfit = monthlyProfit * 12;
    const breakeven = monthlyProfit > 0 ? Math.ceil(cost / monthlyProfit) : Infinity;
    const roi = ((yearlyProfit - cost) / cost * 100).toFixed(0);

    return (
        <div className="max-w-3xl mx-auto">
            <div className="bg-white border border-gray-200 rounded-2xl p-6 md:p-8 shadow-sm">
                {/* Sliders */}
                <div className="grid md:grid-cols-2 gap-6 mb-8">
                    <div>
                        <label className="flex items-center justify-between text-sm text-gray-600 mb-3">
                            <span className="font-medium">Number of Clients</span>
                            <span className="text-xl font-bold text-gray-900">{clients}</span>
                        </label>
                        <input
                            type="range"
                            min={1}
                            max={50}
                            value={clients}
                            onChange={(e) => setClients(Number(e.target.value))}
                            className="w-full h-2 bg-gray-100 rounded-full appearance-none cursor-pointer accent-emerald-600"
                        />
                        <div className="flex justify-between text-[10px] text-gray-400 mt-1">
                            <span>1 client</span>
                            <span>50 clients</span>
                        </div>
                    </div>
                    <div>
                        <label className="flex items-center justify-between text-sm text-gray-600 mb-3">
                            <span className="font-medium">Monthly Retainer (₹)</span>
                            <span className="text-xl font-bold text-gray-900">₹{retainer.toLocaleString("en-IN")}</span>
                        </label>
                        <input
                            type="range"
                            min={2000}
                            max={15000}
                            step={500}
                            value={retainer}
                            onChange={(e) => setRetainer(Number(e.target.value))}
                            className="w-full h-2 bg-gray-100 rounded-full appearance-none cursor-pointer accent-emerald-600"
                        />
                        <div className="flex justify-between text-[10px] text-gray-400 mt-1">
                            <span>₹2,000</span>
                            <span>₹15,000</span>
                        </div>
                    </div>
                </div>

                {/* Results */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4 text-center">
                        <p className="text-[11px] text-emerald-600 uppercase tracking-wider mb-1 font-semibold">Monthly Revenue</p>
                        <p className="text-xl md:text-2xl font-black text-gray-900">₹{monthlyRevenue.toLocaleString("en-IN")}</p>
                    </div>
                    <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4 text-center">
                        <p className="text-[11px] text-emerald-600 uppercase tracking-wider mb-1 font-semibold">Monthly Profit</p>
                        <p className="text-xl md:text-2xl font-black text-emerald-700">₹{Math.round(monthlyProfit).toLocaleString("en-IN")}</p>
                        <p className="text-[10px] text-emerald-500 mt-0.5">90% margin</p>
                    </div>
                    <div className={`rounded-xl p-4 text-center border ${breakeven <= 4 ? "bg-amber-50 border-amber-200" : "bg-gray-50 border-gray-200"}`}>
                        <p className="text-[11px] text-amber-600 uppercase tracking-wider mb-1 font-semibold">Breakeven</p>
                        <p className="text-xl md:text-2xl font-black text-gray-900">{breakeven === Infinity ? "—" : `${breakeven} mo`}</p>
                        {breakeven <= 4 && <p className="text-[10px] text-amber-500 mt-0.5">⚡ Rapid payback!</p>}
                    </div>
                    <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 text-center">
                        <p className="text-[11px] text-blue-600 uppercase tracking-wider mb-1 font-semibold">Annual ROI</p>
                        <p className="text-xl md:text-2xl font-black text-blue-700">{Number(roi) > 0 ? `${roi}%` : "—"}</p>
                    </div>
                </div>

                {/* Highlight */}
                {breakeven <= 6 && (
                    <div className="mt-6 bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-center">
                        <p className="text-emerald-700 font-semibold">
                            ✨ With just {clients} clients at ₹{retainer.toLocaleString("en-IN")}/mo, your ₹1 Lakh investment pays for itself in <span className="text-emerald-800 font-black">{breakeven} months</span>
                        </p>
                        <p className="text-sm text-gray-500 mt-1">Then it&apos;s pure profit — ₹{Math.round(yearlyProfit - cost).toLocaleString("en-IN")} net annually</p>
                    </div>
                )}
            </div>
        </div>
    );
}

/* ──────────────────── FEATURE TOOLKIT ──────────────────── */
const toolkitFeatures = [
    { title: "AI Post Generation", desc: "Auto-create engaging posts for Google, Facebook & Instagram with one click", icon: Sparkles, tag: null },
    { title: "AI Image Generation", desc: "Generate stunning visuals for social media without any design skills", icon: Zap, tag: null },
    { title: "Google Review Auto-Reply", desc: "AI crafts personalized, on-brand responses to every review instantly", icon: MessageSquare, tag: null },
    { title: "Magic QR System", desc: "Smart QR codes that filter happy customers to Google Reviews", icon: QrCode, tag: "Exclusive" },
    { title: "AI Competitor Analysis", desc: "See exactly how competitors rank and find gaps to exploit", icon: BarChart3, tag: "Our Moat" },
    { title: "GMB Health Audit", desc: "Score any business out of 100 — your ultimate lead generation hook", icon: Shield, tag: "Lead Gen" },
    { title: "AI Growth Engine", desc: "Chat with your AI strategist for custom growth roadmaps and advice", icon: Bot, tag: "Game Changer" },
    { title: "WhatsApp Alerts", desc: "Get instant notifications for new reviews and business updates", icon: Phone, tag: "Coming Soon" },
    { title: "Multi-Location Dashboard", desc: "Manage multiple business locations from one unified view", icon: MapPin, tag: null },
    { title: "Franchise Sub-accounts", desc: "Create and manage up to 25 client accounts under your franchise", icon: Users, tag: null },
    { title: "Coin-based Pricing", desc: "Flexible pay-per-use model — no expensive monthly subscriptions", icon: IndianRupee, tag: null },
    { title: "Social Media Scheduling", desc: "Plan a full content calendar and auto-publish across all platforms", icon: Clock, tag: null },
];

/* ──────────────────── MAIN PAGE ──────────────────── */
export default function FranchisePage() {
    const [formData, setFormData] = useState({ name: "", phone: "", email: "", city: "", experience: "" });
    const [submitting, setSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);

    const handleApply = async () => {
        if (!formData.name || !formData.phone || !formData.city) return;
        setSubmitting(true);
        try {
            const res = await fetch("/api/franchise/applications", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ ...formData, investment: "1L_EARLY" }),
            });
            if (res.ok) setSubmitted(true);
        } catch {
            //
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="min-h-screen bg-white text-gray-900">
            {/* ═══════ NAV ═══════ */}
            <nav className="fixed top-0 w-full z-50 bg-white/90 backdrop-blur-xl border-b border-gray-100 shadow-sm">
                <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
                    <Link href="/" className="flex items-center gap-2.5 font-bold text-xl">
                        <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center">
                            <TrendingUp className="w-4 h-4 text-white" />
                        </div>
                        <span className="tracking-tight">Pro<span className="text-emerald-600">Rank</span><span className="text-gray-400 font-semibold">.in</span></span>
                    </Link>
                    <div className="hidden md:flex items-center gap-6 text-sm text-gray-500">
                        <Link href="/" className="hover:text-gray-900 transition-colors">Home</Link>
                        <Link href="/pricing" className="hover:text-gray-900 transition-colors">Pricing</Link>
                        <a href="#features" className="hover:text-gray-900 transition-colors">Features</a>
                        <a href="#calculator" className="hover:text-gray-900 transition-colors">ROI Calculator</a>
                        <a href="#toolkit" className="hover:text-gray-900 transition-colors">AI Toolkit</a>
                        <a href="#pricing" className="hover:text-gray-900 transition-colors">License</a>
                    </div>
                    <a href="#apply" className="bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-all shadow-sm">
                        Apply Now
                    </a>
                </div>
            </nav>

            {/* ═══════ HERO ═══════ */}
            <section className="pt-32 pb-20 px-4 relative overflow-hidden bg-gradient-to-b from-emerald-50/60 via-white to-white">
                {/* Subtle gradient orbs */}
                <div className="absolute top-20 -left-40 w-96 h-96 bg-emerald-100/40 rounded-full blur-3xl" />
                <div className="absolute top-40 -right-40 w-96 h-96 bg-blue-100/30 rounded-full blur-3xl" />

                <div className="max-w-5xl mx-auto text-center relative z-10">
                    <div className="inline-flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-full px-4 py-1.5 text-xs text-amber-700 font-medium mb-4">
                        <Clock className="w-3 h-3" />
                        Early Bird Closes March 31, 2026 — Only ₹1 Lakh
                    </div>
                    <div className="inline-flex items-center gap-2 bg-red-50 border border-red-200 rounded-full px-4 py-1.5 text-xs text-red-600 font-semibold mb-6">
                        <MapPin className="w-3 h-3" />
                        🔒 Only 3 Franchise Licenses Per City — Territory Exclusivity Guaranteed
                    </div>

                    <h1 className="text-4xl md:text-6xl lg:text-7xl font-black leading-[1.1] mb-6 text-gray-900">
                        Launch Your<br />
                        <span className="text-emerald-600">AI Marketing Agency</span>
                        <br />
                        Without Hiring a Team
                    </h1>

                    <p className="text-lg md:text-xl text-gray-500 max-w-3xl mx-auto mb-8 leading-relaxed">
                        Get the <strong className="text-gray-800">complete ProRank franchise</strong> — an autonomous AI agent that manages
                        Google Business Profiles, replies to reviews, generates posts, and finds new clients.{" "}
                        <strong className="text-emerald-600">90% of the work is done by AI.</strong>
                    </p>

                    {/* Pricing comparison */}
                    <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-10">
                        <div className="bg-white border-2 border-emerald-500 rounded-2xl p-6 w-64 relative shadow-lg shadow-emerald-100">
                            <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-emerald-600 text-white text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                                Early Bird
                            </div>
                            <p className="text-sm text-emerald-600 mb-1 font-medium">FY 2025-26</p>
                            <p className="text-4xl font-black text-gray-900">₹1<span className="text-2xl">Lakh</span></p>
                            <p className="text-xs text-gray-500 mt-1">One-time license fee</p>
                        </div>

                        <div className="text-gray-300 text-2xl font-bold">→</div>

                        <div className="bg-gray-50 border border-gray-200 rounded-2xl p-6 w-64 opacity-60">
                            <p className="text-sm text-gray-400 mb-1">After FY 25-26</p>
                            <p className="text-4xl font-black text-gray-400 relative inline-flex items-baseline">
                                <span>₹5</span><span className="text-2xl">Lakh</span>
                                <span className="absolute left-0 right-0 top-1/2 h-[2px] bg-red-400/70 -translate-y-1/2" />
                            </p>
                            <p className="text-xs text-gray-400 mt-1">Standard price</p>
                        </div>
                    </div>

                    <a href="#apply" className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-lg px-8 py-4 rounded-2xl transition-all shadow-lg shadow-emerald-200 hover:shadow-emerald-300">
                        Apply for Franchise
                        <ArrowRight className="w-5 h-5" />
                    </a>
                </div>
            </section>

            {/* ═══════ COUNTDOWN ═══════ */}
            <section className="py-12 px-4 border-y border-gray-100 bg-gray-50">
                <div className="max-w-4xl mx-auto text-center">
                    <p className="text-sm text-amber-600 font-semibold mb-4 uppercase tracking-wider">⏰ Early Bird Offer Ends In</p>
                    <CountdownTimer />
                    <p className="text-gray-500 text-sm mt-4">After this, the license price increases to ₹5,00,000</p>
                    <div className="mt-6 inline-flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl px-5 py-2.5 text-sm text-red-600 font-semibold">
                        <Shield className="w-4 h-4" />
                        Territory Exclusivity: Only 3 franchises allowed per city — zero competition between partners
                    </div>
                </div>
            </section>

            {/* ═══════ FEATURES ═══════ */}
            <section id="features" className="py-20 px-4">
                <div id="toolkit"></div>
                <div className="max-w-6xl mx-auto">
                    <div className="text-center mb-14">
                        <h2 className="text-3xl md:text-4xl font-black mb-3 text-gray-900">What You Get as a Franchise Partner</h2>
                        <p className="text-gray-500 max-w-2xl mx-auto">A complete AI-powered local SEO agency toolkit that does 90% of the work for you</p>
                    </div>

                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
                        {[
                            { icon: Bot, title: "Autonomous AI Agent", desc: "AI-powered agent monitors GMB profiles 24/7, detects issues, and takes action without your input.", tag: "🔥 Exclusive", tagColor: "bg-orange-50 text-orange-600 border-orange-200" },
                            { icon: BarChart3, title: "AI Competitor Analysis", desc: "Our #1 moat. Analyze any competitor's Google presence and generate insights they can't match.", tag: "🎯 Lead Gen Tool", tagColor: "bg-blue-50 text-blue-600 border-blue-200" },
                            { icon: Star, title: "GMB Health Audit", desc: "Score any business out of 100. Use this as your hook to find and close clients in minutes.", tag: "🪝 Sales Hook", tagColor: "bg-emerald-50 text-emerald-600 border-emerald-200" },
                            { icon: QrCode, title: "Magic QR System", desc: "Smart QR codes that filter negative feedback privately and route happy customers to Google Reviews.", tag: "", tagColor: "" },
                            { icon: Sparkles, title: "AI Post + Image Gen", desc: "Generate stunning social media posts with AI-crafted captions and images for Google, Facebook & Instagram.", tag: "", tagColor: "" },
                            { icon: MessageSquare, title: "Smart Review Replies", desc: "AI auto-replies to every Google review with context-aware, brand-appropriate responses.", tag: "", tagColor: "" },
                            { icon: Users, title: "Client Management", desc: "Manage 50+ clients from one dashboard. Add sub-accounts, distribute coins, track performance.", tag: "", tagColor: "" },
                            { icon: Globe, title: "Multi-Location Support", desc: "Handle franchisees with 50+ branches — all locations managed from a single view.", tag: "", tagColor: "" },
                            { icon: Shield, title: "WhatsApp Alerts", desc: "Get instant WhatsApp notifications when clients receive new reviews. Approve AI replies on-the-go.", tag: "Coming Phase 2", tagColor: "bg-gray-50 text-gray-500 border-gray-200" },
                        ].map((f) => (
                            <div key={f.title} className="group bg-white border border-gray-200 rounded-2xl p-6 hover:border-emerald-300 hover:shadow-lg hover:shadow-emerald-50 transition-all duration-300">
                                <div className="flex items-center gap-3 mb-3">
                                    <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center group-hover:bg-emerald-100 transition-colors">
                                        <f.icon className="w-5 h-5 text-emerald-600" />
                                    </div>
                                    {f.tag && <span className={`text-[10px] px-2 py-0.5 rounded-full border font-medium ${f.tagColor}`}>{f.tag}</span>}
                                </div>
                                <h3 className="text-lg font-bold text-gray-900 mb-1.5">{f.title}</h3>
                                <p className="text-sm text-gray-500 leading-relaxed">{f.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ═══════ ROI CALCULATOR ═══════ */}
            <section id="calculator" className="py-20 px-4 bg-gray-50">
                <div className="max-w-6xl mx-auto">
                    <div className="text-center mb-10">
                        <div className="inline-flex items-center gap-2 bg-emerald-50 border border-emerald-200 rounded-full px-4 py-1.5 text-xs text-emerald-600 font-medium mb-4">
                            <Calculator className="w-3 h-3" />
                            Interactive ROI Calculator
                        </div>
                        <h2 className="text-3xl md:text-4xl font-black mb-3 text-gray-900">See Your Return on Investment</h2>
                        <p className="text-gray-500 max-w-2xl mx-auto">
                            Adjust the sliders. The AI handles 90% of the work — your profit margin is almost the entire retainer.
                        </p>
                    </div>
                    <ROICalculator />
                </div>
            </section>

            {/* ═══════ THE COMPLETE AI TOOLKIT ═══════ */}
            <section id="toolkit" className="py-20 px-4">
                <div className="max-w-5xl mx-auto">
                    <div className="text-center mb-12">
                        <div className="inline-flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold px-3 py-1 rounded-full mb-4">
                            <Sparkles className="w-3.5 h-3.5" /> 12 AI-Powered Tools Included
                        </div>
                        <h2 className="text-3xl md:text-4xl font-black mb-3 text-gray-900">The Complete AI Toolkit</h2>
                        <p className="text-gray-500 max-w-2xl mx-auto">Everything your franchise needs to dominate local search and manage client reputations — all powered by AI.</p>
                    </div>

                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {toolkitFeatures.map((f) => (
                            <div key={f.title} className="relative bg-white border border-gray-200 rounded-xl p-5 hover:shadow-md hover:border-emerald-200 transition-all group">
                                <div className="flex items-start gap-3">
                                    <div className="w-10 h-10 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0 group-hover:bg-emerald-100 transition-colors">
                                        <f.icon className="w-5 h-5 text-emerald-600" />
                                    </div>
                                    <div>
                                        <h3 className="text-sm font-bold text-gray-900 mb-1 flex items-center gap-2">
                                            {f.title}
                                            {f.tag && <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-600 border border-emerald-200 font-medium">{f.tag}</span>}
                                        </h3>
                                        <p className="text-xs text-gray-500 leading-relaxed">{f.desc}</p>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ═══════ HOW IT WORKS ═══════ */}
            <section className="py-20 px-4 bg-gray-50">
                <div className="max-w-5xl mx-auto">
                    <div className="text-center mb-14">
                        <h2 className="text-3xl md:text-4xl font-black mb-3 text-gray-900">How to Close Your First 5 Clients</h2>
                        <p className="text-gray-500">Use our AI GMB Health Audit as your &quot;lead gen hook&quot;</p>
                    </div>

                    <div className="grid md:grid-cols-3 gap-6">
                        {[
                            { step: "01", title: "Run Free Audit", desc: "Walk into any local business. Scan their Google profile. Show them their score out of 100.", icon: BarChart3 },
                            { step: "02", title: "Show the Gap", desc: "Highlight missing photos, bad reviews, weak categories. Compare with competitors using AI analysis.", icon: TrendingUp },
                            { step: "03", title: "Close the Deal", desc: "Offer to fix everything for ₹5K/month. The AI does 90% of the work. You keep 90% profit.", icon: Trophy },
                        ].map((s) => (
                            <div key={s.step} className="relative bg-white border border-gray-200 rounded-2xl p-6 text-center shadow-sm hover:shadow-md transition-shadow">
                                <span className="text-5xl font-black text-emerald-50 absolute top-4 right-4">{s.step}</span>
                                <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto mb-4">
                                    <s.icon className="w-7 h-7 text-emerald-600" />
                                </div>
                                <h3 className="text-lg font-bold mb-2 text-gray-900">{s.title}</h3>
                                <p className="text-sm text-gray-500 leading-relaxed">{s.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ═══════ PRICING ═══════ */}
            <section id="pricing" className="py-20 px-4">
                <div className="max-w-5xl mx-auto">
                    <div className="text-center mb-10">
                        <h2 className="text-3xl md:text-4xl font-black mb-3 text-gray-900">Simple, One-Time Licensing</h2>
                        <p className="text-gray-500">No monthly platform fees. No revenue sharing. Just a one-time license.</p>
                        <div className="mt-4 inline-flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-full px-5 py-2 text-sm text-amber-700 font-medium">
                            🏆 Why ₹5 Lakh after FY 25-26? — Territory Exclusivity: only 3 licenses per city. First movers get guaranteed exclusivity.
                        </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-6 max-w-3xl mx-auto">
                        {/* Early Bird */}
                        <div className="relative bg-white border-2 border-emerald-500 rounded-2xl p-8 overflow-hidden shadow-lg shadow-emerald-50">
                            <div className="absolute top-0 right-0 bg-emerald-600 text-white text-[10px] font-bold px-4 py-1.5 rounded-bl-xl uppercase tracking-wider">
                                Limited Time
                            </div>
                            <h3 className="text-xl font-bold mb-1 text-gray-900">Early Bird</h3>
                            <p className="text-xs text-gray-500 mb-4">Valid until March 31, 2026</p>
                            <p className="text-5xl font-black mb-6 text-gray-900">₹1<span className="text-2xl font-bold text-gray-500">Lakh</span></p>
                            <ul className="space-y-3 mb-8 text-sm">
                                {["Full ProRank platform access", "25 client sub-accounts", "AI Post + Image generation", "AI Competitor Analysis", "GMB Health Audit tool", "Magic QR system", "Review auto-reply", "Multi-location dashboard", "WhatsApp alerts (Phase 2)", "Lifetime updates included"].map((f) => (
                                    <li key={f} className="flex items-center gap-2 text-gray-600">
                                        <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                                        {f}
                                    </li>
                                ))}
                            </ul>
                            <a href="#apply" className="block w-full text-center bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3.5 rounded-xl transition-all shadow-md shadow-emerald-200">
                                Apply Now — ₹1 Lakh
                            </a>
                        </div>

                        {/* Standard */}
                        <div className="bg-gray-50 border border-gray-200 rounded-2xl p-8 opacity-70">
                            <h3 className="text-xl font-bold mb-1 text-gray-400">Standard</h3>
                            <p className="text-xs text-gray-400 mb-4">After April 1, 2026</p>
                            <p className="text-5xl font-black text-gray-400 mb-6">₹5<span className="text-2xl font-bold text-gray-300">Lakh</span></p>
                            <ul className="space-y-3 mb-8 text-sm">
                                {["Everything in Early Bird", "50 client sub-accounts", "Full AI Growth Agent", "WhatsApp Command Center", "Autonomous monitoring", "Priority support", "Custom branding", "Dedicated account manager", "Advanced analytics", "API access"].map((f) => (
                                    <li key={f} className="flex items-center gap-2 text-gray-400">
                                        <CheckCircle2 className="w-4 h-4 text-gray-300 flex-shrink-0" />
                                        {f}
                                    </li>
                                ))}
                            </ul>
                            <div className="block w-full text-center bg-gray-200 text-gray-400 font-bold py-3.5 rounded-xl cursor-not-allowed">
                                Available After March 2026
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ═══════ APPLICATION FORM ═══════ */}
            <section id="apply" className="py-20 px-4 bg-gray-50">
                <div className="max-w-xl mx-auto">
                    <div className="text-center mb-10">
                        <h2 className="text-3xl md:text-4xl font-black mb-3 text-gray-900">Apply for Your Franchise</h2>
                        <p className="text-gray-500">Limited Early Bird slots available. Lock in the ₹1 Lakh rate today.</p>
                        <p className="text-xs text-red-500 mt-2 font-medium">⚠️ Only 3 franchise licenses per city. Once your city is full, applications close.</p>
                    </div>

                    {submitted ? (
                        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-8 text-center">
                            <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-4" />
                            <h3 className="text-xl font-bold text-gray-900 mb-2">Application Received! 🎉</h3>
                            <p className="text-gray-500">We&apos;ll contact you within 24 hours to discuss your franchise opportunity.</p>
                        </div>
                    ) : (
                        <div className="bg-white border border-gray-200 rounded-2xl p-6 md:p-8 space-y-5 shadow-sm">
                            <div>
                                <label className="text-sm font-medium text-gray-700 block mb-2">Full Name *</label>
                                <input
                                    type="text"
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    placeholder="Your name"
                                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-900 placeholder:text-gray-400 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-200 outline-none transition-all"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-sm font-medium text-gray-700 block mb-2">Phone *</label>
                                    <input
                                        type="tel"
                                        value={formData.phone}
                                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                        placeholder="+91 XXXXX XXXXX"
                                        className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-900 placeholder:text-gray-400 focus:border-emerald-500 outline-none transition-all"
                                    />
                                </div>
                                <div>
                                    <label className="text-sm font-medium text-gray-700 block mb-2">City *</label>
                                    <input
                                        type="text"
                                        value={formData.city}
                                        onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                                        placeholder="Mumbai, Delhi..."
                                        className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-900 placeholder:text-gray-400 focus:border-emerald-500 outline-none transition-all"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="text-sm font-medium text-gray-700 block mb-2">Email (optional)</label>
                                <input
                                    type="email"
                                    value={formData.email}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                    placeholder="you@email.com"
                                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-900 placeholder:text-gray-400 focus:border-emerald-500 outline-none transition-all"
                                />
                            </div>
                            <div>
                                <label className="text-sm font-medium text-gray-700 block mb-2">Tell us about yourself</label>
                                <textarea
                                    value={formData.experience}
                                    onChange={(e) => setFormData({ ...formData, experience: e.target.value })}
                                    placeholder="Your background, why you'd be a great franchise partner..."
                                    rows={3}
                                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-900 placeholder:text-gray-400 focus:border-emerald-500 outline-none transition-all resize-none"
                                />
                            </div>
                            <button
                                onClick={handleApply}
                                disabled={submitting || !formData.name || !formData.phone || !formData.city}
                                className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold py-4 rounded-xl transition-all text-lg shadow-md shadow-emerald-200"
                            >
                                {submitting ? (
                                    <><Loader2 className="w-5 h-5 animate-spin" /> Submitting...</>
                                ) : (
                                    <>Submit Application <ArrowRight className="w-5 h-5" /></>
                                )}
                            </button>
                            <p className="text-[11px] text-gray-400 text-center">
                                By applying, you agree to be contacted by our franchise team.
                            </p>
                        </div>
                    )}
                </div>
            </section>

            {/* ═══════ FOOTER ═══════ */}
            <footer className="py-10 px-4 border-t border-gray-100 bg-white">
                <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-2 text-gray-400 text-sm">
                        <TrendingUp className="w-4 h-4" />
                        <span>© 2026 ProRank — A Distributed AI Agency Platform. A product by Provision.</span>
                    </div>
                    <div className="flex items-center gap-6 text-sm text-gray-400">
                        <Link href="/" className="hover:text-gray-700 transition-colors">Home</Link>
                        <Link href="/login" className="hover:text-gray-700 transition-colors">Login</Link>
                        <a href="mailto:hello@prorank.in" className="hover:text-gray-700 transition-colors">Contact</a>
                    </div>
                </div>
            </footer>
        </div>
    );
}
