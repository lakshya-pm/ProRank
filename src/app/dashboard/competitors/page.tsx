"use client";

import { useState } from "react";
import {
    Trophy, Search, TrendingUp, TrendingDown, Zap, ChevronRight,
    BarChart3, Target, Lightbulb, ArrowUpRight, Loader2, Crown, Medal
} from "lucide-react";
import { cn } from "@/lib/utils";

interface CompetitorInsight {
    tip: string;
    impact: "HIGH" | "MEDIUM" | "LOW";
}

interface AnalysisResult {
    insights: CompetitorInsight[];
    suggestedKeywords: string[];
    contentIdeas: string[];
}

export default function CompetitorsPage() {
    const [businessName, setBusinessName] = useState("");
    const [category, setCategory] = useState("");
    const [location, setLocation] = useState("");
    const [loading, setLoading] = useState(false);
    const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
    const [error, setError] = useState("");

    const handleAnalyze = async () => {
        if (!businessName || !category || !location) {
            setError("All fields are required");
            return;
        }
        setLoading(true);
        setError("");

        try {
            const res = await fetch("/api/competitors/analyze", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ businessName, category, location }),
            });
            const data = await res.json();
            if (data.success) {
                setAnalysis(data.analysis);
            } else {
                setError(data.error || "Analysis failed");
            }
        } catch {
            setError("Failed to run analysis");
        } finally {
            setLoading(false);
        }
    };

    const impactColor = (impact: string) => {
        switch (impact) {
            case "HIGH": return "text-red-400 bg-red-500/10 border-red-500/30";
            case "MEDIUM": return "text-yellow-400 bg-yellow-500/10 border-yellow-500/30";
            case "LOW": return "text-emerald-400 bg-emerald-500/10 border-emerald-500/30";
            default: return "text-gray-500";
        }
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-white flex items-center gap-3">
                        <Trophy className="w-7 h-7 text-yellow-400" />
                        Competitor Intelligence
                    </h1>
                    <p className="text-gray-500 mt-1">
                        AI-powered competitive analysis &amp; leaderboard
                    </p>
                </div>
                <div className="px-3 py-1.5 bg-amber-500/10 border border-amber-500/30 rounded-full text-amber-400 text-xs font-medium">
                    50 coins per analysis
                </div>
            </div>

            {/* Analysis Form */}
            <div className="bg-white border border-gray-200 rounded-2xl p-6 backdrop-blur-sm">
                <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                    <Search className="w-5 h-5 text-emerald-600" />
                    Run Competitive Analysis
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                        <label className="block text-sm text-gray-500 mb-1.5">Business Name</label>
                        <input
                            type="text"
                            value={businessName}
                            onChange={(e) => setBusinessName(e.target.value)}
                            placeholder="e.g., My Coffee Shop"
                            className="w-full bg-gray-50 border border-gray-300/50 rounded-xl px-4 py-2.5 text-white placeholder:text-gray-400 focus:border-blue-500 outline-none transition-all"
                        />
                    </div>
                    <div>
                        <label className="block text-sm text-gray-500 mb-1.5">Category</label>
                        <input
                            type="text"
                            value={category}
                            onChange={(e) => setCategory(e.target.value)}
                            placeholder="e.g., Cafe & Restaurant"
                            className="w-full bg-gray-50 border border-gray-300/50 rounded-xl px-4 py-2.5 text-white placeholder:text-gray-400 focus:border-blue-500 outline-none transition-all"
                        />
                    </div>
                    <div>
                        <label className="block text-sm text-gray-500 mb-1.5">Location</label>
                        <input
                            type="text"
                            value={location}
                            onChange={(e) => setLocation(e.target.value)}
                            placeholder="e.g., Koramangala, Bangalore"
                            className="w-full bg-gray-50 border border-gray-300/50 rounded-xl px-4 py-2.5 text-white placeholder:text-gray-400 focus:border-blue-500 outline-none transition-all"
                        />
                    </div>
                </div>

                {error && (
                    <p className="text-red-400 text-sm mt-3">{error}</p>
                )}

                <button
                    onClick={handleAnalyze}
                    disabled={loading}
                    className="mt-4 flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-medium px-6 py-2.5 rounded-xl transition-all"
                >
                    {loading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                        <Zap className="w-4 h-4" />
                    )}
                    {loading ? "Analyzing..." : "Run AI Analysis"}
                </button>
            </div>

            {/* Results */}
            {analysis && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Insights */}
                    <div className="lg:col-span-2 bg-white border border-gray-200 rounded-2xl p-6 backdrop-blur-sm">
                        <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                            <Target className="w-5 h-5 text-red-400" />
                            AI Insights
                        </h2>
                        <div className="space-y-3">
                            {analysis.insights.map((insight, i) => (
                                <div
                                    key={i}
                                    className="flex items-start gap-3 p-4 bg-gray-50/40 rounded-xl border border-gray-100"
                                >
                                    <div className="flex-shrink-0 mt-0.5">
                                        {i === 0 && <Crown className="w-5 h-5 text-yellow-400" />}
                                        {i === 1 && <Medal className="w-5 h-5 text-gray-600" />}
                                        {i === 2 && <Medal className="w-5 h-5 text-amber-600" />}
                                        {i > 2 && <ChevronRight className="w-5 h-5 text-gray-400" />}
                                    </div>
                                    <div className="flex-1">
                                        <p className="text-white text-sm">{insight.tip}</p>
                                        <span className={cn(
                                            "inline-block mt-2 px-2 py-0.5 text-xs font-medium rounded-full border",
                                            impactColor(insight.impact)
                                        )}>
                                            {insight.impact} IMPACT
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Keywords & Content Ideas */}
                    <div className="space-y-6">
                        <div className="bg-white border border-gray-200 rounded-2xl p-6 backdrop-blur-sm">
                            <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                                <BarChart3 className="w-5 h-5 text-emerald-400" />
                                Suggested Keywords
                            </h2>
                            <div className="flex flex-wrap gap-2">
                                {analysis.suggestedKeywords.map((kw, i) => (
                                    <span
                                        key={i}
                                        className="px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-full text-xs font-medium"
                                    >
                                        {kw}
                                    </span>
                                ))}
                            </div>
                        </div>

                        <div className="bg-white border border-gray-200 rounded-2xl p-6 backdrop-blur-sm">
                            <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                                <Lightbulb className="w-5 h-5 text-yellow-400" />
                                Content Ideas
                            </h2>
                            <div className="space-y-2">
                                {analysis.contentIdeas.map((idea, i) => (
                                    <div
                                        key={i}
                                        className="flex items-center gap-2 p-3 bg-gray-50/40 rounded-xl text-sm text-gray-600 hover:text-gray-900 transition-colors cursor-pointer group"
                                    >
                                        <ArrowUpRight className="w-4 h-4 text-emerald-600 group-hover:scale-110 transition-transform" />
                                        {idea}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Empty State */}
            {!analysis && !loading && (
                <div className="text-center py-16">
                    <Trophy className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-xl font-semibold text-gray-500 mb-2">
                        Know Your Competition
                    </h3>
                    <p className="text-gray-400 max-w-md mx-auto">
                        Enter your business details above to get AI-powered insights on how to outrank your local competitors.
                    </p>
                </div>
            )}
        </div>
    );
}
