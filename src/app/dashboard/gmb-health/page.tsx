"use client";

import { useState } from "react";
import {
    Heart,
    AlertTriangle,
    CheckCircle2,
    TrendingUp,
    Download,
    RefreshCw,
    Loader2,
    ChevronRight,
    Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface HealthScore {
    overall: number;
    profileBasics: number;
    servicesCat: number;
    contentQuality: number;
    reviews: number;
    activity: number;
}

interface Recommendation {
    issue: string;
    description: string;
    priority: "HIGH" | "MEDIUM" | "LOW";
}

export default function GmbHealthPage() {
    const [loading, setLoading] = useState(false);
    const [score, setScore] = useState<HealthScore | null>(null);
    const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
    const [doingRight, setDoingRight] = useState<string[]>([]);

    const handleRunAudit = async () => {
        setLoading(true);
        try {
            const res = await fetch("/api/gmb-health/audit", { method: "POST" });
            const data = await res.json();
            if (data.success) {
                setScore(data.score);
                setRecommendations(data.recommendations || []);
                setDoingRight(data.doingRight || []);
            }
        } catch {
            setScore(null);
        } finally {
            setLoading(false);
        }
    };

    const getScoreColor = (s: number, max: number) => {
        const pct = (s / max) * 100;
        if (pct >= 80) return "text-accent-light";
        if (pct >= 60) return "text-warning-light";
        return "text-danger-light";
    };

    const getOverallColor = (s: number) => {
        if (s >= 80) return { ring: "border-accent", text: "text-accent-light", bg: "bg-accent/10" };
        if (s >= 60) return { ring: "border-warning", text: "text-warning-light", bg: "bg-warning/10" };
        return { ring: "border-danger", text: "text-danger-light", bg: "bg-danger/10" };
    };

    const priorityColors = {
        HIGH: "bg-danger/15 text-danger-light border-danger/30",
        MEDIUM: "bg-warning/15 text-warning-light border-warning/30",
        LOW: "bg-brand/15 text-brand-light border-brand/30",
    };

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-text-primary">GMB Health Audit</h2>
                    <p className="text-text-secondary text-sm">AI-powered analysis of your Google Business Profile</p>
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={handleRunAudit}
                        disabled={loading}
                        className="flex items-center gap-2 bg-brand hover:bg-brand-deep text-white font-semibold px-5 py-2.5 rounded-xl transition-all disabled:opacity-50"
                    >
                        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                        {score ? "Re-run Audit" : "Run Audit"}
                    </button>
                    {score && (
                        <button className="flex items-center gap-2 glass text-text-secondary hover:text-text-primary px-4 py-2.5 rounded-xl transition-colors">
                            <Download className="w-4 h-4" />
                            Export PDF
                        </button>
                    )}
                </div>
            </div>

            {!score ? (
                /* ═══════ EMPTY STATE ═══════ */
                <div className="glass rounded-xl p-16 text-center">
                    <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-rose-500/20 to-rose-600/10 border border-rose-500/20 flex items-center justify-center mx-auto mb-6">
                        <Heart className="w-10 h-10 text-rose-400" />
                    </div>
                    <h3 className="text-xl font-semibold text-text-primary mb-2">Check Your Profile Health</h3>
                    <p className="text-text-secondary max-w-md mx-auto mb-6">
                        Get an AI-powered audit of your Google Business Profile scored out of 100, with actionable recommendations.
                    </p>
                    <button
                        onClick={handleRunAudit}
                        disabled={loading}
                        className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-8 py-3.5 rounded-xl transition-all shadow-md shadow-emerald-200"
                    >
                        {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
                        {loading ? "Analyzing..." : "Start Health Audit"}
                    </button>
                </div>
            ) : (
                <>
                    {/* ═══════ SCORE OVERVIEW ═══════ */}
                    <div className="grid lg:grid-cols-3 gap-6">
                        {/* Main score */}
                        <div className="glass rounded-xl p-8 flex flex-col items-center justify-center">
                            <div className={cn("w-36 h-36 rounded-full border-[6px] flex items-center justify-center", getOverallColor(score.overall).ring, getOverallColor(score.overall).bg)}>
                                <div className="text-center">
                                    <div className={cn("text-4xl font-bold", getOverallColor(score.overall).text)}>{score.overall}</div>
                                    <div className="text-xs text-text-muted">/100</div>
                                </div>
                            </div>
                            <h3 className="text-lg font-semibold text-text-primary mt-4">Overall Score</h3>
                            <p className="text-sm text-text-muted">
                                {score.overall >= 80 ? "Excellent!" : score.overall >= 60 ? "Needs improvement" : "Critical issues"}
                            </p>
                        </div>

                        {/* Score breakdown */}
                        <div className="lg:col-span-2 glass rounded-xl p-6 space-y-4">
                            <h3 className="font-semibold text-text-primary mb-2">Score Breakdown</h3>
                            {[
                                { label: "Profile Basics", score: score.profileBasics, max: 15 },
                                { label: "Services & Categories", score: score.servicesCat, max: 20 },
                                { label: "Content Quality", score: score.contentQuality, max: 15 },
                                { label: "Reviews & Reputation", score: score.reviews, max: 25 },
                                { label: "Activity & Freshness", score: score.activity, max: 25 },
                            ].map((item) => (
                                <div key={item.label}>
                                    <div className="flex justify-between text-sm mb-1">
                                        <span className="text-text-secondary">{item.label}</span>
                                        <span className={cn("font-semibold font-mono", getScoreColor(item.score, item.max))}>
                                            {item.score}/{item.max}
                                        </span>
                                    </div>
                                    <div className="h-2 bg-surface-dark rounded-full overflow-hidden">
                                        <div
                                            className={cn(
                                                "h-full rounded-full transition-all duration-1000",
                                                (item.score / item.max * 100) >= 80 ? "bg-accent" : (item.score / item.max * 100) >= 60 ? "bg-warning" : "bg-danger"
                                            )}
                                            style={{ width: `${(item.score / item.max) * 100}%` }}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* ═══════ RECOMMENDATIONS + DOING RIGHT ═══════ */}
                    <div className="grid lg:grid-cols-2 gap-6">
                        <div className="glass rounded-xl p-6">
                            <h3 className="font-semibold text-text-primary mb-4 flex items-center gap-2">
                                <AlertTriangle className="w-5 h-5 text-warning" />
                                Action Required ({recommendations.length})
                            </h3>
                            <div className="space-y-3">
                                {recommendations.map((rec, i) => (
                                    <div key={i} className="bg-surface-dark/50 rounded-lg p-3 flex items-start gap-3">
                                        <span className={cn("text-[10px] font-semibold px-2 py-0.5 rounded-full border shrink-0 mt-0.5", priorityColors[rec.priority])}>
                                            {rec.priority}
                                        </span>
                                        <div>
                                            <h4 className="text-sm font-medium text-text-primary">{rec.issue}</h4>
                                            <p className="text-xs text-text-muted mt-0.5">{rec.description}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="glass rounded-xl p-6">
                            <h3 className="font-semibold text-text-primary mb-4 flex items-center gap-2">
                                <CheckCircle2 className="w-5 h-5 text-accent" />
                                What You&apos;re Doing Right
                            </h3>
                            <div className="space-y-2">
                                {doingRight.map((item, i) => (
                                    <div key={i} className="flex items-center gap-3 bg-surface-dark/50 rounded-lg p-3">
                                        <CheckCircle2 className="w-4 h-4 text-accent shrink-0" />
                                        <span className="text-sm text-text-secondary">{item}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
