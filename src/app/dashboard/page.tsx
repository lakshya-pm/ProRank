"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
    Plus,
    Star,
    QrCode,
    Heart,
    TrendingUp,
    ArrowUpRight,
    Coins,
    FileText,
    MessageSquare,
    BarChart3,
    Sparkles,
    Zap,
} from "lucide-react";
import { cn, formatCoins } from "@/lib/utils";
import { PlatformIconBadge } from "@/components/PlatformLogos";

interface DashboardStats {
    totalPosts: number;
    pendingReviews: number;
    healthScore: number | null;
    coinBalance: number;
}

interface PlatformConfig {
    name: string;
    type: "GOOGLE" | "FACEBOOK" | "INSTAGRAM";
    connected: boolean;
    connectUrl: string;
}

const quickActions = [
    {
        icon: Plus,
        label: "Create AI Post",
        description: "Generate a post with AI",
        href: "/dashboard/posts?action=new",
        gradient: "from-brand to-brand-deep",
    },
    {
        icon: MessageSquare,
        label: "Review Replies",
        description: "Manage Google reviews",
        href: "/dashboard/reviews",
        gradient: "from-accent to-emerald-700",
    },
    {
        icon: QrCode,
        label: "Magic QR",
        description: "Generate feedback QR",
        href: "/dashboard/magic-qr",
        gradient: "from-teal-600 to-teal-700",
    },
    {
        icon: Heart,
        label: "GMB Health",
        description: "Audit your profile",
        href: "/dashboard/gmb-health",
        gradient: "from-amber-500 to-amber-600",
    },
];

export default function DashboardPage() {
    const [stats, setStats] = useState<DashboardStats>({
        totalPosts: 0,
        pendingReviews: 0,
        healthScore: null,
        coinBalance: 0,
    });
    const [greeting, setGreeting] = useState("Hello");
    const [platforms, setPlatforms] = useState<PlatformConfig[]>([
        { name: "Google Business Profile", type: "GOOGLE", connected: false, connectUrl: "/api/auth/google" },
        { name: "Facebook", type: "FACEBOOK", connected: false, connectUrl: "/api/auth/facebook" },
        { name: "Instagram", type: "INSTAGRAM", connected: false, connectUrl: "/api/auth/facebook" },
    ]);

    useEffect(() => {
        const hour = new Date().getHours();
        if (hour < 12) setGreeting("Good morning");
        else if (hour < 17) setGreeting("Good afternoon");
        else setGreeting("Good evening");

        // Fetch real stats
        fetch("/api/dashboard/stats")
            .then((r) => r.json())
            .then((data) => {
                if (data.success) {
                    setStats({
                        totalPosts: data.totalPosts || 0,
                        pendingReviews: data.pendingReviews || 0,
                        healthScore: data.healthScore ?? null,
                        coinBalance: data.coinBalance || 0,
                    });
                }
            })
            .catch(() => { /* fallback to defaults */ });

        // Fetch platform connection status
        fetch("/api/settings")
            .then((r) => r.json())
            .then((data) => {
                if (data.success && data.user?.platforms) {
                    const connectedTypes = data.user.platforms.map((p: { type: string }) => p.type);
                    setPlatforms((prev) =>
                        prev.map((p) => {
                            const typeMap: Record<string, string> = {
                                "Google Business Profile": "GOOGLE",
                                "Facebook": "FACEBOOK",
                                "Instagram": "INSTAGRAM",
                            };
                            return { ...p, connected: connectedTypes.includes(typeMap[p.name]) };
                        })
                    );
                }
            })
            .catch(() => {});
    }, []);

    return (
        <div className="space-y-6 animate-fade-in">
            {/* ═══════ WELCOME BANNER ═══════ */}
            <div className="glow-card glass rounded-2xl p-6 md:p-8">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div>
                        <h2 className="text-2xl md:text-3xl font-bold text-text-primary">
                            {greeting} 👋
                        </h2>
                        <p className="text-text-secondary mt-1">
                            Here&apos;s what&apos;s happening with your business today.
                        </p>
                    </div>
                    <Link
                        href="/dashboard/posts?action=new"
                        className="inline-flex items-center gap-2 bg-brand hover:bg-brand-deep text-white font-semibold px-6 py-3 rounded-xl transition-all hover:shadow-[0_0_20px_rgba(37,99,235,0.3)] hover:-translate-y-0.5 shrink-0"
                    >
                        <Sparkles className="w-5 h-5" />
                        Create AI Post
                    </Link>
                </div>
            </div>

            {/* ═══════ STAT CARDS ═══════ */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 stagger-children">
                <StatCard
                    icon={FileText}
                    label="Total Posts"
                    value={stats.totalPosts.toString()}
                    change="+12%"
                    color="brand"
                />
                <StatCard
                    icon={Star}
                    label="Pending Reviews"
                    value={stats.pendingReviews.toString()}
                    change="3 new"
                    color="warning"
                />
                <StatCard
                    icon={BarChart3}
                    label="GMB Health"
                    value={stats.healthScore !== null ? `${stats.healthScore}/100` : "—"}
                    change="Run audit"
                    color="accent"
                />
                <StatCard
                    icon={Coins}
                    label="Coin Balance"
                    value={formatCoins(stats.coinBalance)}
                    change="Recharge"
                    color="accent"
                    mono
                />
            </div>

            {/* ═══════ QUICK ACTIONS ═══════ */}
            <div>
                <h3 className="text-lg font-semibold text-text-primary mb-4 flex items-center gap-2">
                    <Zap className="w-5 h-5 text-warning" />
                    Quick Actions
                </h3>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 stagger-children">
                    {quickActions.map((action) => (
                        <Link
                            key={action.label}
                            href={action.href}
                            className="glass rounded-xl p-5 hover:bg-surface-elevated/50 transition-all duration-300 group"
                        >
                            <div
                                className={cn(
                                    "w-11 h-11 rounded-lg bg-gradient-to-br flex items-center justify-center mb-3 group-hover:scale-110 transition-transform",
                                    action.gradient
                                )}
                            >
                                <action.icon className="w-5 h-5 text-gray-900" />
                            </div>
                            <h4 className="font-semibold text-text-primary text-sm mb-0.5">{action.label}</h4>
                            <p className="text-text-muted text-xs">{action.description}</p>
                        </Link>
                    ))}
                </div>
            </div>

            {/* ═══════ PLATFORM CONNECTIONS ═══════ */}
            <div>
                <h3 className="text-lg font-semibold text-text-primary mb-4 flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-accent" />
                    Connected Platforms
                </h3>
                <div className="grid md:grid-cols-3 gap-4 stagger-children">
                    {platforms.map((p) => (
                        <PlatformCard
                            key={p.name}
                            name={p.name}
                            type={p.type}
                            connected={p.connected}
                            connectUrl={p.connectUrl}
                        />
                    ))}
                </div>
            </div>
        </div>
    );
}

function StatCard({
    icon: Icon,
    label,
    value,
    change,
    color,
    mono,
}: {
    icon: React.ElementType;
    label: string;
    value: string;
    change: string;
    color: string;
    mono?: boolean;
}) {
    const colorMap: Record<string, string> = {
        brand: "text-brand-light bg-brand/10 border-brand/20",
        accent: "text-accent-light bg-accent/10 border-accent/20",
        warning: "text-warning-light bg-warning/10 border-warning/20",
    };

    return (
        <div className="glass rounded-xl p-4 md:p-5">
            <div className="flex items-center justify-between mb-3">
                <div className={cn("w-9 h-9 rounded-lg border flex items-center justify-center", colorMap[color])}>
                    <Icon className="w-4 h-4" />
                </div>
                <span className="text-xs text-accent-light flex items-center gap-0.5">
                    <ArrowUpRight className="w-3 h-3" />
                    {change}
                </span>
            </div>
            <div className={cn("text-2xl font-bold text-text-primary", mono && "font-mono")}>{value}</div>
            <div className="text-xs text-text-muted mt-0.5">{label}</div>
        </div>
    );
}

function PlatformCard({
    name,
    type,
    connected,
    connectUrl,
}: {
    name: string;
    type: "GOOGLE" | "FACEBOOK" | "INSTAGRAM";
    connected: boolean;
    connectUrl: string;
}) {
    return (
        <div className="glass rounded-xl p-5 flex items-center justify-between">
            <div className="flex items-center gap-3">
                <PlatformIconBadge type={type} size="md" />
                <div>
                    <h4 className="font-medium text-text-primary text-sm">{name}</h4>
                    <span className={cn("text-xs", connected ? "text-accent" : "text-text-muted")}>
                        {connected ? "Connected" : "Not connected"}
                    </span>
                </div>
            </div>
            {connected ? (
                <span className="text-xs font-medium px-3 py-1.5 rounded-lg text-accent bg-accent/10 border border-accent/20">
                    ✓ Connected
                </span>
            ) : (
                <a
                    href={connectUrl}
                    className="text-xs font-medium px-3 py-1.5 rounded-lg text-brand bg-brand/10 hover:bg-brand/20 border border-brand/20 transition-colors"
                >
                    Connect
                </a>
            )}
        </div>
    );
}
