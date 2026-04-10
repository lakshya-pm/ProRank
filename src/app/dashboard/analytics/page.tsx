"use client";

import {
    BarChart3,
    TrendingUp,
    TrendingDown,
    Eye,
    Search,
    MousePointerClick,
    Phone,
    MapPin,
    Calendar,
} from "lucide-react";
import { cn } from "@/lib/utils";

const metrics = [
    { label: "Total Views", value: "2,847", change: "+18%", up: true, icon: Eye },
    { label: "Search Queries", value: "1,234", change: "+12%", up: true, icon: Search },
    { label: "Website Clicks", value: "456", change: "+24%", up: true, icon: MousePointerClick },
    { label: "Phone Calls", value: "89", change: "-3%", up: false, icon: Phone },
    { label: "Direction Requests", value: "203", change: "+7%", up: true, icon: MapPin },
    { label: "Posts Published", value: "24", change: "+6", up: true, icon: Calendar },
];

const weeklyData = [
    { day: "Mon", views: 120, clicks: 34 },
    { day: "Tue", views: 150, clicks: 42 },
    { day: "Wed", views: 180, clicks: 55 },
    { day: "Thu", views: 165, clicks: 48 },
    { day: "Fri", views: 200, clicks: 62 },
    { day: "Sat", views: 280, clicks: 78 },
    { day: "Sun", views: 240, clicks: 65 },
];

export default function AnalyticsPage() {
    const maxViews = Math.max(...weeklyData.map((d) => d.views));

    return (
        <div className="space-y-6 animate-fade-in">
            <div>
                <h2 className="text-2xl font-bold text-text-primary">Analytics</h2>
                <p className="text-text-secondary text-sm">Track your business performance across platforms</p>
            </div>

            {/* ═══════ METRIC CARDS ═══════ */}
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 stagger-children">
                {metrics.map((m) => (
                    <div key={m.label} className="glass rounded-xl p-4">
                        <div className="flex items-center justify-between mb-3">
                            <div className="w-9 h-9 rounded-lg bg-brand/10 border border-brand/20 flex items-center justify-center">
                                <m.icon className="w-4 h-4 text-brand-light" />
                            </div>
                            <span className={cn("text-xs font-medium flex items-center gap-0.5", m.up ? "text-accent-light" : "text-danger-light")}>
                                {m.up ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                                {m.change}
                            </span>
                        </div>
                        <div className="text-2xl font-bold text-text-primary font-mono">{m.value}</div>
                        <div className="text-xs text-text-muted mt-0.5">{m.label}</div>
                    </div>
                ))}
            </div>

            {/* ═══════ WEEKLY CHART ═══════ */}
            <div className="glass rounded-xl p-6">
                <div className="flex items-center justify-between mb-6">
                    <h3 className="font-semibold text-text-primary">Weekly Views</h3>
                    <div className="flex items-center gap-4 text-xs">
                        <span className="flex items-center gap-1.5">
                            <span className="w-3 h-3 rounded-sm bg-brand" />
                            Views
                        </span>
                        <span className="flex items-center gap-1.5">
                            <span className="w-3 h-3 rounded-sm bg-accent" />
                            Clicks
                        </span>
                    </div>
                </div>

                <div className="flex items-end gap-2 h-48">
                    {weeklyData.map((d) => (
                        <div key={d.day} className="flex-1 flex flex-col items-center gap-1">
                            <div className="w-full flex flex-col items-center gap-1" style={{ height: "180px" }}>
                                <div className="w-full flex gap-0.5 items-end flex-1">
                                    <div
                                        className="flex-1 bg-brand/40 hover:bg-brand/60 rounded-t-sm transition-colors"
                                        style={{ height: `${(d.views / maxViews) * 100}%` }}
                                        title={`${d.views} views`}
                                    />
                                    <div
                                        className="flex-1 bg-accent/40 hover:bg-accent/60 rounded-t-sm transition-colors"
                                        style={{ height: `${(d.clicks / maxViews) * 100}%` }}
                                        title={`${d.clicks} clicks`}
                                    />
                                </div>
                            </div>
                            <span className="text-[10px] text-text-muted">{d.day}</span>
                        </div>
                    ))}
                </div>
            </div>

            {/* ═══════ TOP SEARCH QUERIES ═══════ */}
            <div className="glass rounded-xl p-6">
                <h3 className="font-semibold text-text-primary mb-4">Top Search Queries</h3>
                <div className="space-y-3">
                    {[
                        { query: "best restaurant near me", impressions: 342, clicks: 45 },
                        { query: "cafe with wifi mumbai", impressions: 278, clicks: 38 },
                        { query: "breakfast places", impressions: 234, clicks: 29 },
                        { query: "birthday party venue", impressions: 189, clicks: 22 },
                        { query: "veg restaurant", impressions: 156, clicks: 18 },
                    ].map((q, i) => (
                        <div key={i} className="flex items-center justify-between bg-surface-dark/50 rounded-lg px-4 py-3">
                            <div className="flex items-center gap-3">
                                <span className="text-xs text-text-muted font-mono w-4">{i + 1}</span>
                                <span className="text-sm text-text-primary">{q.query}</span>
                            </div>
                            <div className="flex items-center gap-4 text-xs">
                                <span className="text-text-muted">{q.impressions} views</span>
                                <span className="text-accent-light font-medium">{q.clicks} clicks</span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
