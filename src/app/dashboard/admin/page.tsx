"use client";

import { useState, useEffect } from "react";
import {
    Shield, Users, Coins, FileText, TrendingUp,
    CheckCircle2, XCircle, Clock, Loader2, UserPlus,
    ChevronRight, BarChart3, ArrowUpRight, ArrowDownLeft,
} from "lucide-react";
import { cn, formatCoins } from "@/lib/utils";

interface AdminStats {
    totalUsers: number;
    totalFranchises: number;
    totalPosts: number;
    totalTransactions: number;
    pendingApplications: number;
    totalCoinsInCirculation: number;
}

interface Franchise {
    id: string;
    name: string | null;
    phone: string;
    email: string | null;
    role: string;
    coinBalance: number;
    city: string | null;
    isActive: boolean;
    createdAt: string;
    _count: { clients: number };
}

interface Application {
    id: string;
    name: string;
    phone: string;
    email: string | null;
    city: string;
    experience: string | null;
    investment: string | null;
    status: string;
    notes: string | null;
    createdAt: string;
}

interface Transaction {
    id: string;
    userName: string;
    userRole: string;
    type: string;
    amount: number;
    coins: number;
    description: string;
    createdAt: string;
}

export default function AdminPage() {
    const [stats, setStats] = useState<AdminStats | null>(null);
    const [franchises, setFranchises] = useState<Franchise[]>([]);
    const [applications, setApplications] = useState<Application[]>([]);
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [tab, setTab] = useState<"overview" | "franchises" | "applications" | "transactions">("overview");
    const [actionLoading, setActionLoading] = useState<string | null>(null);

    useEffect(() => {
        fetchAdmin();
    }, []);

    const fetchAdmin = async () => {
        try {
            const res = await fetch("/api/admin/stats");
            const data = await res.json();
            if (data.success) {
                setStats(data.stats);
                setFranchises(data.franchises);
                setApplications(data.applications);
                setTransactions(data.recentTransactions);
            } else {
                setError(data.error || "Access denied");
            }
        } catch {
            setError("Failed to load admin data");
        } finally {
            setLoading(false);
        }
    };

    const handleApplication = async (appId: string, status: "APPROVED" | "REJECTED" | "CONTACTED") => {
        setActionLoading(appId);
        try {
            const res = await fetch("/api/admin/applications", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ applicationId: appId, status }),
            });
            const data = await res.json();
            if (data.success) {
                setApplications((prev) =>
                    prev.map((a) => (a.id === appId ? { ...a, status } : a))
                );
                if (status === "APPROVED") fetchAdmin(); // Refresh stats
            }
        } catch { /* */ }
        setActionLoading(null);
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <Loader2 className="w-8 h-8 animate-spin text-brand" />
            </div>
        );
    }

    if (error) {
        return (
            <div className="text-center py-16">
                <Shield className="w-16 h-16 text-danger mx-auto mb-4" />
                <h3 className="text-xl font-bold text-text-primary">Access Denied</h3>
                <p className="text-text-secondary mt-2">{error}</p>
            </div>
        );
    }

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-text-primary flex items-center gap-3">
                        <Shield className="w-7 h-7 text-brand" />
                        Admin Panel
                    </h1>
                    <p className="text-text-secondary mt-1">Platform overview & franchise management</p>
                </div>
            </div>

            {/* Stat Cards */}
            {stats && (
                <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
                    <StatCard icon={Users} label="Total Users" value={stats.totalUsers} color="brand" />
                    <StatCard icon={UserPlus} label="Franchises" value={stats.totalFranchises} color="accent" />
                    <StatCard icon={FileText} label="Posts" value={stats.totalPosts} color="brand" />
                    <StatCard icon={BarChart3} label="Transactions" value={stats.totalTransactions} color="accent" />
                    <StatCard icon={Clock} label="Pending Apps" value={stats.pendingApplications} color="warning" />
                    <StatCard icon={Coins} label="Coins Circulating" value={stats.totalCoinsInCirculation} color="accent" mono />
                </div>
            )}

            {/* Tabs */}
            <div className="flex gap-1 bg-surface-card rounded-xl p-1">
                {(["overview", "franchises", "applications", "transactions"] as const).map((t) => (
                    <button
                        key={t}
                        onClick={() => setTab(t)}
                        className={cn(
                            "flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-all capitalize",
                            tab === t ? "bg-brand text-white" : "text-text-muted hover:text-text-primary"
                        )}
                    >
                        {t}
                    </button>
                ))}
            </div>

            {/* Tab Content */}
            {tab === "overview" && (
                <div className="grid lg:grid-cols-2 gap-6">
                    {/* Recent Applications */}
                    <div className="glass rounded-xl p-6">
                        <h3 className="font-semibold text-text-primary mb-4 flex items-center gap-2">
                            <UserPlus className="w-5 h-5 text-brand" />
                            Recent Applications
                        </h3>
                        <div className="space-y-2">
                            {applications.slice(0, 5).map((app) => (
                                <div key={app.id} className="flex items-center justify-between bg-surface-dark/50 rounded-lg px-4 py-3">
                                    <div>
                                        <p className="text-sm font-medium text-text-primary">{app.name}</p>
                                        <p className="text-xs text-text-muted">{app.city} · {app.phone}</p>
                                    </div>
                                    <StatusBadge status={app.status} />
                                </div>
                            ))}
                            {applications.length === 0 && (
                                <p className="text-text-muted text-sm text-center py-4">No applications yet</p>
                            )}
                        </div>
                    </div>

                    {/* Recent Transactions */}
                    <div className="glass rounded-xl p-6">
                        <h3 className="font-semibold text-text-primary mb-4 flex items-center gap-2">
                            <TrendingUp className="w-5 h-5 text-accent" />
                            Recent Activity
                        </h3>
                        <div className="space-y-2">
                            {transactions.slice(0, 8).map((tx) => (
                                <div key={tx.id} className="flex items-center justify-between bg-surface-dark/50 rounded-lg px-3 py-2">
                                    <div className="flex items-center gap-2">
                                        <div className={cn(
                                            "w-6 h-6 rounded flex items-center justify-center text-xs",
                                            tx.coins > 0 ? "bg-accent/15 text-accent" : "bg-brand/15 text-brand-light"
                                        )}>
                                            {tx.coins > 0 ? <ArrowDownLeft className="w-3 h-3" /> : <ArrowUpRight className="w-3 h-3" />}
                                        </div>
                                        <div>
                                            <p className="text-xs font-medium text-text-primary">{tx.description}</p>
                                            <p className="text-[10px] text-text-muted">{tx.userName} · {tx.userRole}</p>
                                        </div>
                                    </div>
                                    <span className={cn("text-xs font-mono font-semibold", tx.coins > 0 ? "text-accent" : "text-text-secondary")}>
                                        {tx.coins > 0 ? "+" : ""}{tx.coins}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {tab === "franchises" && (
                <div className="glass rounded-xl p-6">
                    <h3 className="font-semibold text-text-primary mb-4">All Franchise Owners</h3>
                    {franchises.length === 0 ? (
                        <p className="text-text-muted text-center py-8">No franchise owners yet</p>
                    ) : (
                        <div className="space-y-3">
                            {franchises.map((f) => (
                                <div key={f.id} className="flex items-center justify-between bg-surface-dark/50 rounded-xl p-4">
                                    <div className="flex items-center gap-4">
                                        <div className="w-10 h-10 rounded-full bg-brand/15 flex items-center justify-center text-brand font-bold text-sm">
                                            {(f.name || f.phone)[0].toUpperCase()}
                                        </div>
                                        <div>
                                            <p className="font-medium text-text-primary">{f.name || f.phone}</p>
                                            <p className="text-xs text-text-muted">{f.city || "—"} · {f.phone}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-6 text-right">
                                        <div>
                                            <p className="text-sm font-bold text-text-primary font-mono">{f._count.clients}</p>
                                            <p className="text-[10px] text-text-muted">Clients</p>
                                        </div>
                                        <div>
                                            <p className="text-sm font-bold text-accent font-mono">{formatCoins(f.coinBalance)}</p>
                                            <p className="text-[10px] text-text-muted">Coins</p>
                                        </div>
                                        <StatusBadge status={f.isActive ? "ACTIVE" : "INACTIVE"} />
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {tab === "applications" && (
                <div className="glass rounded-xl p-6">
                    <h3 className="font-semibold text-text-primary mb-4">Franchise Applications</h3>
                    {applications.length === 0 ? (
                        <p className="text-text-muted text-center py-8">No applications yet</p>
                    ) : (
                        <div className="space-y-3">
                            {applications.map((app) => (
                                <div key={app.id} className="bg-surface-dark/50 rounded-xl p-4 space-y-3">
                                    <div className="flex items-start justify-between">
                                        <div>
                                            <p className="font-medium text-text-primary">{app.name}</p>
                                            <p className="text-xs text-text-muted">{app.city} · {app.phone} · {app.email || "no email"}</p>
                                            {app.experience && <p className="text-xs text-text-secondary mt-1">Experience: {app.experience}</p>}
                                            <p className="text-xs text-text-muted mt-1">Tier: {app.investment === "1L_EARLY" ? "₹1L Early Bird" : "₹5L Standard"}</p>
                                        </div>
                                        <StatusBadge status={app.status} />
                                    </div>
                                    {app.status === "PENDING" && (
                                        <div className="flex gap-2">
                                            <button
                                                onClick={() => handleApplication(app.id, "CONTACTED")}
                                                disabled={actionLoading === app.id}
                                                className="px-3 py-1.5 text-xs font-medium bg-warning/15 text-warning-light border border-warning/30 rounded-lg hover:bg-warning/25 transition-colors"
                                            >
                                                Mark Contacted
                                            </button>
                                            <button
                                                onClick={() => handleApplication(app.id, "APPROVED")}
                                                disabled={actionLoading === app.id}
                                                className="px-3 py-1.5 text-xs font-medium bg-accent/15 text-accent-light border border-accent/30 rounded-lg hover:bg-accent/25 transition-colors"
                                            >
                                                <CheckCircle2 className="w-3 h-3 inline mr-1" />
                                                Approve
                                            </button>
                                            <button
                                                onClick={() => handleApplication(app.id, "REJECTED")}
                                                disabled={actionLoading === app.id}
                                                className="px-3 py-1.5 text-xs font-medium bg-danger/15 text-danger-light border border-danger/30 rounded-lg hover:bg-danger/25 transition-colors"
                                            >
                                                <XCircle className="w-3 h-3 inline mr-1" />
                                                Reject
                                            </button>
                                        </div>
                                    )}
                                    {app.status === "CONTACTED" && (
                                        <div className="flex gap-2">
                                            <button
                                                onClick={() => handleApplication(app.id, "APPROVED")}
                                                disabled={actionLoading === app.id}
                                                className="px-3 py-1.5 text-xs font-medium bg-accent/15 text-accent-light border border-accent/30 rounded-lg hover:bg-accent/25 transition-colors"
                                            >
                                                Approve
                                            </button>
                                            <button
                                                onClick={() => handleApplication(app.id, "REJECTED")}
                                                disabled={actionLoading === app.id}
                                                className="px-3 py-1.5 text-xs font-medium bg-danger/15 text-danger-light border border-danger/30 rounded-lg hover:bg-danger/25 transition-colors"
                                            >
                                                Reject
                                            </button>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {tab === "transactions" && (
                <div className="glass rounded-xl p-6">
                    <h3 className="font-semibold text-text-primary mb-4">Recent Transactions</h3>
                    <div className="space-y-2">
                        {transactions.map((tx) => (
                            <div key={tx.id} className="flex items-center justify-between bg-surface-dark/50 rounded-lg px-4 py-3">
                                <div className="flex items-center gap-3">
                                    <div className={cn(
                                        "w-8 h-8 rounded-lg flex items-center justify-center",
                                        tx.coins > 0 ? "bg-accent/15 text-accent-light" : "bg-brand/15 text-brand-light"
                                    )}>
                                        {tx.coins > 0 ? <ArrowDownLeft className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                                    </div>
                                    <div>
                                        <p className="text-sm font-medium text-text-primary">{tx.description}</p>
                                        <p className="text-xs text-text-muted">{tx.userName} · {tx.userRole} · {new Date(tx.createdAt).toLocaleDateString()}</p>
                                    </div>
                                </div>
                                <span className={cn("font-semibold font-mono text-sm", tx.coins > 0 ? "text-accent-light" : "text-text-secondary")}>
                                    {tx.coins > 0 ? "+" : ""}{tx.coins}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

function StatCard({ icon: Icon, label, value, color, mono }: {
    icon: React.ElementType; label: string; value: number; color: string; mono?: boolean;
}) {
    const colorMap: Record<string, string> = {
        brand: "text-brand-light bg-brand/10",
        accent: "text-accent-light bg-accent/10",
        warning: "text-warning-light bg-warning/10",
    };
    return (
        <div className="glass rounded-xl p-4">
            <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center mb-2", colorMap[color])}>
                <Icon className="w-4 h-4" />
            </div>
            <div className={cn("text-xl font-bold text-text-primary", mono && "font-mono")}>{value.toLocaleString("en-IN")}</div>
            <div className="text-xs text-text-muted">{label}</div>
        </div>
    );
}

function StatusBadge({ status }: { status: string }) {
    const styles: Record<string, string> = {
        PENDING: "bg-warning/15 text-warning-light border-warning/30",
        CONTACTED: "bg-brand/15 text-brand-light border-brand/30",
        APPROVED: "bg-accent/15 text-accent-light border-accent/30",
        REJECTED: "bg-danger/15 text-danger-light border-danger/30",
        ACTIVE: "bg-accent/15 text-accent-light border-accent/30",
        INACTIVE: "bg-surface-elevated text-text-muted border-border-default",
    };
    return (
        <span className={cn("px-2 py-0.5 text-[10px] font-medium rounded-full border", styles[status] || styles.PENDING)}>
            {status}
        </span>
    );
}
