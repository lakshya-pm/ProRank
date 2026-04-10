"use client";

import { useState, useEffect, createContext, useContext } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
    LayoutDashboard,
    FileText,
    Star,
    QrCode,
    BarChart3,
    Image,
    Search,
    Heart,
    Wallet,
    Settings,
    LogOut,
    TrendingUp,
    Coins,
    ChevronLeft,
    Menu,
    Globe,
    Loader2,
    Trophy,
    MapPin,
    Users,
    ArrowRightLeft,
    Shield,
    Sparkles,
    X,
    ArrowRight,
} from "lucide-react";
import { cn, formatCoins } from "@/lib/utils";

interface User {
    id: string;
    phone: string;
    name: string | null;
    email: string | null;
    role: string;
    coinBalance: number;
    avatarUrl: string | null;
    _count?: { platforms: number; posts: number };
}

const UserContext = createContext<User | null>(null);
export const useUser = () => useContext(UserContext);

const baseNavItems = [
    { href: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
    { href: "/dashboard/growth", icon: Sparkles, label: "Growth" },
    { href: "/dashboard/posts", icon: FileText, label: "Posts" },
    { href: "/dashboard/reviews", icon: Star, label: "Reviews" },
    { href: "/dashboard/magic-qr", icon: QrCode, label: "Magic QR" },
    { href: "/dashboard/gmb-health", icon: Heart, label: "GMB Health" },
    { href: "/dashboard/competitors", icon: Trophy, label: "Competitors" },
    { href: "/dashboard/locations", icon: MapPin, label: "Locations" },
    { href: "/dashboard/analytics", icon: BarChart3, label: "Analytics" },
    { href: "/dashboard/assets", icon: Image, label: "Assets" },
    { href: "/dashboard/keywords", icon: Search, label: "Keywords" },
    { href: "/dashboard/wallet", icon: Wallet, label: "Wallet" },
    { href: "/dashboard/settings", icon: Settings, label: "Settings" },
];

const franchiseNavItems = [
    { href: "/dashboard/clients", icon: Users, label: "My Clients" },
    { href: "/dashboard/wallet?tab=transfer", icon: ArrowRightLeft, label: "Distribute Coins" },
];

const adminNavItems = [
    { href: "/dashboard/admin", icon: Shield, label: "Admin Panel" },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
    const [collapsed, setCollapsed] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);
    const [showOnboarding, setShowOnboarding] = useState(false);
    const pathname = usePathname();
    const router = useRouter();

    useEffect(() => {
        fetchUser();
    }, []);

    const fetchUser = async () => {
        try {
            const res = await fetch("/api/auth/me");
            const data = await res.json();
            if (data.success) {
                setUser(data.user);
                // Show onboarding if 0 platforms and not dismissed
                if (data.user._count?.platforms === 0 && !localStorage.getItem("prorank_onboarding_dismissed")) {
                    setShowOnboarding(true);
                }
            } else {
                router.push("/login");
            }
        } catch {
            router.push("/login");
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = async () => {
        await fetch("/api/auth/logout", { method: "POST" });
        router.push("/login");
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-surface-dark flex items-center justify-center">
                <div className="flex flex-col items-center gap-4">
                    <Loader2 className="w-8 h-8 text-brand animate-spin" />
                    <p className="text-text-secondary">Loading ProRank...</p>
                </div>
            </div>
        );
    }

    return (
        <UserContext.Provider value={user}>
            <div className="min-h-screen bg-surface-dark flex">
                {/* Mobile overlay */}
                {mobileOpen && (
                    <div
                        className="fixed inset-0 bg-black/60 z-40 lg:hidden"
                        onClick={() => setMobileOpen(false)}
                    />
                )}

                {/* ═══════ ONBOARDING POPUP ═══════ */}
                {showOnboarding && (
                    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
                        <div className="bg-surface-card rounded-2xl border border-border-subtle shadow-2xl max-w-lg w-full p-8 relative animate-in fade-in zoom-in-95 duration-300">
                            <button
                                onClick={() => {
                                    setShowOnboarding(false);
                                    localStorage.setItem("prorank_onboarding_dismissed", "1");
                                }}
                                className="absolute top-4 right-4 p-1 rounded-lg hover:bg-surface-hover text-text-muted hover:text-text-primary transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>

                            <div className="text-center mb-6">
                                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center mx-auto mb-4 shadow-lg shadow-emerald-500/20">
                                    <Sparkles className="w-7 h-7 text-white" />
                                </div>
                                <h2 className="text-xl font-bold text-text-primary mb-1">Welcome to ProRank! 🎉</h2>
                                <p className="text-text-secondary text-sm">
                                    Connect your business platforms so our AI can analyze your presence and create a personalized growth plan.
                                </p>
                            </div>

                            <div className="space-y-3 mb-6">
                                {[
                                    { name: "Google Business Profile", desc: "Reviews, Maps ranking, posts", color: "from-blue-500 to-blue-600", icon: "G", href: "/api/auth/google" },
                                    { name: "Facebook Page", desc: "Posts, engagement, audience", color: "from-blue-600 to-blue-700", icon: "f", href: "/api/auth/facebook" },
                                    { name: "Instagram", desc: "Content, followers, reach", color: "from-pink-500 to-purple-600", icon: "📷", href: "/api/auth/facebook" },
                                ].map((p) => (
                                    <a
                                        key={p.name}
                                        href={p.href}
                                        className="flex items-center justify-between bg-surface-dark/50 rounded-xl px-4 py-3.5 border border-border-default hover:border-brand/30 hover:bg-surface-hover transition-all group"
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className={cn("w-10 h-10 rounded-lg bg-gradient-to-br flex items-center justify-center text-white font-bold text-sm", p.color)}>
                                                {p.icon}
                                            </div>
                                            <div>
                                                <p className="text-sm font-semibold text-text-primary">{p.name}</p>
                                                <p className="text-xs text-text-muted">{p.desc}</p>
                                            </div>
                                        </div>
                                        <ArrowRight className="w-4 h-4 text-text-muted group-hover:text-brand group-hover:translate-x-0.5 transition-all" />
                                    </a>
                                ))}
                            </div>

                            <button
                                onClick={() => {
                                    setShowOnboarding(false);
                                    localStorage.setItem("prorank_onboarding_dismissed", "1");
                                }}
                                className="w-full text-center text-sm text-text-muted hover:text-text-secondary transition-colors py-2"
                            >
                                Skip for now — I&apos;ll connect later
                            </button>
                        </div>
                    </div>
                )}

                {/* ═══════ SIDEBAR ═══════ */}
                <aside
                    className={cn(
                        "fixed top-0 left-0 h-full z-50 flex flex-col border-r border-border-subtle bg-surface-card transition-all duration-300",
                        collapsed ? "w-[72px]" : "w-64",
                        mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
                    )}
                >
                    {/* Logo */}
                    <div className="h-16 flex items-center px-4 border-b border-border-subtle shrink-0">
                        <Link href="/dashboard" className="flex items-center gap-2 overflow-hidden">
                            <div className="w-9 h-9 rounded-lg bg-emerald-600 flex items-center justify-center shrink-0">
                                <TrendingUp className="w-5 h-5 text-white" />
                            </div>
                            {!collapsed && (
                                <span className="text-lg font-bold text-text-primary whitespace-nowrap tracking-tight">Pro<span className="text-brand">Rank</span><span className="text-text-muted font-semibold">.in</span></span>
                            )}
                        </Link>
                    </div>

                    {/* Nav items */}
                    <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-1">
                        {(() => {
                            let items = [...baseNavItems];
                            if (user?.role === "FRANCHISE" || user?.role === "MASTER_FRANCHISE" || user?.role === "ADMIN") {
                                items = [...items.slice(0, 2), ...franchiseNavItems, ...items.slice(2)];
                            }
                            if (user?.role === "ADMIN") {
                                items = [...items, ...adminNavItems];
                            }
                            return items;
                        })().map((item) => {
                            const isActive = pathname === item.href;
                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    onClick={() => setMobileOpen(false)}
                                    className={cn(
                                        "flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 group",
                                        isActive
                                            ? "bg-brand/15 text-brand-light border border-brand/20"
                                            : "text-text-secondary hover:text-text-primary hover:bg-surface-hover"
                                    )}
                                    title={collapsed ? item.label : undefined}
                                >
                                    <item.icon className={cn("w-5 h-5 shrink-0", isActive && "text-brand-light")} />
                                    {!collapsed && (
                                        <span className="text-sm font-medium whitespace-nowrap">{item.label}</span>
                                    )}
                                </Link>
                            );
                        })}
                    </nav>

                    {/* Bottom controls */}
                    <div className="border-t border-border-subtle p-3 space-y-2">
                        {!collapsed && user && (
                            <div className="coin-badge rounded-lg px-3 py-2 flex items-center gap-2 mb-2">
                                <Coins className="w-4 h-4" />
                                <span className="text-sm font-semibold">{formatCoins(user.coinBalance)} coins</span>
                            </div>
                        )}
                        <button
                            onClick={handleLogout}
                            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-text-muted hover:text-danger hover:bg-danger/10 transition-all"
                            title={collapsed ? "Logout" : undefined}
                        >
                            <LogOut className="w-5 h-5 shrink-0" />
                            {!collapsed && <span className="text-sm font-medium">Logout</span>}
                        </button>
                    </div>

                    {/* Collapse toggle */}
                    <button
                        onClick={() => setCollapsed(!collapsed)}
                        className="hidden lg:flex absolute -right-3 top-20 w-6 h-6 rounded-full bg-surface-elevated border border-border-default items-center justify-center text-text-muted hover:text-text-primary transition-colors"
                    >
                        <ChevronLeft className={cn("w-3.5 h-3.5 transition-transform", collapsed && "rotate-180")} />
                    </button>
                </aside>

                {/* ═══════ MAIN CONTENT ═══════ */}
                <main
                    className={cn(
                        "flex-1 transition-all duration-300 overflow-x-hidden",
                        collapsed ? "lg:ml-[72px]" : "lg:ml-64"
                    )}
                >
                    {/* Header */}
                    <header className="sticky top-0 z-30 h-16 glass border-b border-border-subtle flex items-center justify-between px-4 md:px-6">
                        <div className="flex items-center gap-3">
                            <button
                                onClick={() => setMobileOpen(true)}
                                className="lg:hidden p-2 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover transition-colors"
                            >
                                <Menu className="w-5 h-5" />
                            </button>
                            <h1 className="text-lg font-semibold text-text-primary capitalize">
                                {pathname.split("/").pop() === "dashboard"
                                    ? "Dashboard"
                                    : pathname.split("/").pop()?.replace("-", " ")}
                            </h1>
                        </div>

                        <div className="flex items-center gap-3">
                            {/* Coin badge */}
                            {user && (
                                <Link href="/dashboard/wallet" className="coin-badge rounded-full px-3 py-1.5 flex items-center gap-1.5 hover:bg-accent/20 transition-colors">
                                    <Coins className="w-4 h-4" />
                                    <span className="text-sm font-semibold font-mono">{formatCoins(user.coinBalance)}</span>
                                </Link>
                            )}

                            {/* Platform status */}
                            <Link
                                href="/dashboard/settings"
                                className="hidden md:flex items-center gap-1.5 px-3 py-1.5 glass rounded-full hover:bg-surface-elevated transition-colors"
                            >
                                <Globe className="w-4 h-4 text-text-muted" />
                                <span className="text-xs text-text-secondary">{user?._count?.platforms || 0} Connected</span>
                            </Link>

                            {/* User avatar */}
                            <Link
                                href="/dashboard/settings"
                                className="w-8 h-8 rounded-full bg-brand/20 border border-brand/30 flex items-center justify-center hover:bg-brand/30 transition-colors"
                            >
                                <span className="text-xs font-semibold text-brand-light">
                                    {user?.name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || "U"}
                                </span>
                            </Link>
                        </div>
                    </header>

                    {/* Page content */}
                    <div className="p-4 md:p-6 overflow-x-hidden">
                        {children}
                    </div>
                </main>
            </div>
        </UserContext.Provider>
    );
}
