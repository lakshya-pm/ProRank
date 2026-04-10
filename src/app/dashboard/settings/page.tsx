"use client";

import { useState, useEffect } from "react";
import {
    User,
    Bell,
    Shield,
    Globe,
    Save,
    Loader2,
    LogOut,
    Phone,
    Mail,
    Building,
    CheckCircle2,
    XCircle,
    RefreshCw,
    Trash2,
    Unplug,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface PlatformData {
    id: string;
    type: string;
    accountName: string | null;
    accountEmail: string | null;
    isVerified: boolean;
    connectedAt: string;
}

interface UserData {
    id: string;
    name: string | null;
    email: string | null;
    phone: string;
    businessName: string | null;
    avatarUrl: string | null;
    role: string;
    coinBalance: number;
    platforms: PlatformData[];
}

export default function SettingsPage() {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [businessName, setBusinessName] = useState("");
    const [saving, setSaving] = useState(false);
    const [saveSuccess, setSaveSuccess] = useState(false);
    const [activeTab, setActiveTab] = useState("profile");
    const [userData, setUserData] = useState<UserData | null>(null);
    const [loading, setLoading] = useState(true);
    const [disconnecting, setDisconnecting] = useState<string | null>(null);

    // Fetch user data on mount
    useEffect(() => {
        const fetchSettings = async () => {
            try {
                const res = await fetch("/api/settings");
                const data = await res.json();
                if (data.success && data.user) {
                    setUserData(data.user);
                    setName(data.user.name || "");
                    setEmail(data.user.email || "");
                    setBusinessName(data.user.businessName || "");
                }
            } catch {
                // Handle error silently
            } finally {
                setLoading(false);
            }
        };
        fetchSettings();
    }, []);

    const handleSave = async () => {
        setSaving(true);
        setSaveSuccess(false);
        try {
            const res = await fetch("/api/settings", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name, email, businessName }),
            });
            const data = await res.json();
            if (data.success) {
                setSaveSuccess(true);
                setTimeout(() => setSaveSuccess(false), 3000);
            }
        } catch {
            // Handle error
        } finally {
            setSaving(false);
        }
    };

    const handleDisconnect = async (platformId: string, platformType: string) => {
        if (!confirm(`Disconnect ${platformType}? You can reconnect anytime.`)) return;
        setDisconnecting(platformId);
        try {
            const res = await fetch(`/api/platforms?id=${platformId}`, { method: "DELETE" });
            const data = await res.json();
            if (data.success) {
                setUserData((prev) => prev ? {
                    ...prev,
                    platforms: prev.platforms.filter((p) => p.id !== platformId),
                } : null);
            }
        } catch {
            // Handle error
        } finally {
            setDisconnecting(null);
        }
    };

    const tabs = [
        { id: "profile", label: "Profile", icon: User },
        { id: "notifications", label: "Notifications", icon: Bell },
        { id: "security", label: "Security", icon: Shield },
        { id: "platforms", label: "Platforms", icon: Globe },
    ];

    // Determine connected platforms from DB data
    const connectedPlatformTypes = userData?.platforms?.map(p => p.type) || [];

    const platformConfigs = [
        {
            name: "Google Business Profile",
            type: "GOOGLE",
            icon: "G",
            color: "from-blue-500 to-blue-600",
            connectUrl: "/api/auth/google",
        },
        {
            name: "Facebook",
            type: "FACEBOOK",
            icon: "f",
            color: "from-blue-600 to-blue-700",
            connectUrl: "/api/auth/facebook",
        },
        {
            name: "Instagram",
            type: "INSTAGRAM",
            icon: "📷",
            color: "from-pink-500 to-purple-600",
            connectUrl: "/api/auth/facebook",
        },
    ];

    // Detect login method
    const isEmailLogin = userData?.email && (!userData?.phone || userData?.phone?.startsWith("email_"));
    const loginMethod = isEmailLogin ? "email" : "phone";

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <Loader2 className="w-6 h-6 animate-spin text-brand" />
            </div>
        );
    }

    return (
        <div className="space-y-6 animate-fade-in">
            <div>
                <h2 className="text-2xl font-bold text-text-primary">Settings</h2>
                <p className="text-text-secondary text-sm">Manage your account and preferences</p>
            </div>

            <div className="flex flex-col lg:flex-row gap-6">
                {/* ═══════ SIDEBAR TABS ═══════ */}
                <div className="lg:w-56 space-y-1">
                    {tabs.map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={cn(
                                "w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-all",
                                activeTab === tab.id
                                    ? "bg-brand/15 text-brand-light border border-brand/20"
                                    : "text-text-muted hover:text-text-secondary hover:bg-surface-hover"
                            )}
                        >
                            <tab.icon className="w-4 h-4" />
                            {tab.label}
                        </button>
                    ))}
                </div>

                {/* ═══════ CONTENT ═══════ */}
                <div className="flex-1">
                    {activeTab === "profile" && (
                        <div className="glass rounded-xl p-6 space-y-6">
                            <h3 className="font-semibold text-text-primary">Profile Information</h3>

                            <div className="grid md:grid-cols-2 gap-4">
                                <div>
                                    <label className="text-sm font-medium text-text-secondary block mb-2">
                                        <User className="w-3.5 h-3.5 inline mr-1" /> Full Name
                                    </label>
                                    <input
                                        type="text"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        placeholder="Your full name"
                                        className="w-full bg-surface-card border border-border-default rounded-lg px-4 py-3 text-text-primary placeholder:text-text-muted focus:border-brand outline-none transition-all"
                                    />
                                </div>
                                <div>
                                    <label className="text-sm font-medium text-text-secondary block mb-2">
                                        <Mail className="w-3.5 h-3.5 inline mr-1" /> Email
                                    </label>
                                    <input
                                        type="email"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        placeholder="your@email.com"
                                        className="w-full bg-surface-card border border-border-default rounded-lg px-4 py-3 text-text-primary placeholder:text-text-muted focus:border-brand outline-none transition-all"
                                    />
                                </div>
                                <div className="md:col-span-2">
                                    <label className="text-sm font-medium text-text-secondary block mb-2">
                                        <Building className="w-3.5 h-3.5 inline mr-1" /> Business Name
                                    </label>
                                    <input
                                        type="text"
                                        value={businessName}
                                        onChange={(e) => setBusinessName(e.target.value)}
                                        placeholder="Your business name"
                                        className="w-full bg-surface-card border border-border-default rounded-lg px-4 py-3 text-text-primary placeholder:text-text-muted focus:border-brand outline-none transition-all"
                                    />
                                </div>
                            </div>

                            <div className="flex items-center gap-3">
                                <button
                                    onClick={handleSave}
                                    disabled={saving}
                                    className="flex items-center gap-2 bg-brand hover:bg-brand-deep disabled:opacity-50 text-white font-semibold px-6 py-2.5 rounded-xl transition-all"
                                >
                                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                                    Save Changes
                                </button>
                                {saveSuccess && (
                                    <span className="text-sm text-accent-light flex items-center gap-1">
                                        <CheckCircle2 className="w-4 h-4" /> Saved successfully
                                    </span>
                                )}
                            </div>
                        </div>
                    )}

                    {activeTab === "notifications" && (
                        <div className="glass rounded-xl p-6 space-y-4">
                            <h3 className="font-semibold text-text-primary">Notification Preferences</h3>
                            {[
                                { label: "New review received", desc: "Get notified when a customer leaves a review" },
                                { label: "Post published", desc: "Notification when a scheduled post goes live" },
                                { label: "Low coin balance", desc: "Alert when your coin balance drops below 100" },
                                { label: "Weekly report", desc: "Receive a weekly summary of your business performance" },
                            ].map((item, i) => (
                                <div key={i} className="flex items-center justify-between bg-surface-dark/50 rounded-lg px-4 py-3">
                                    <div>
                                        <p className="text-sm font-medium text-text-primary">{item.label}</p>
                                        <p className="text-xs text-text-muted">{item.desc}</p>
                                    </div>
                                    <label className="relative inline-flex items-center cursor-pointer">
                                        <input type="checkbox" className="sr-only peer" defaultChecked={i < 2} />
                                        <div className="w-10 h-5 bg-surface-elevated rounded-full peer peer-checked:bg-brand transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-5" />
                                    </label>
                                </div>
                            ))}
                        </div>
                    )}

                    {activeTab === "security" && (
                        <div className="glass rounded-xl p-6 space-y-4">
                            <h3 className="font-semibold text-text-primary">Security</h3>
                            <div className="bg-surface-dark/50 rounded-lg px-4 py-3">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        {loginMethod === "email" ? (
                                            <Mail className="w-5 h-5 text-text-muted" />
                                        ) : (
                                            <Phone className="w-5 h-5 text-text-muted" />
                                        )}
                                        <div>
                                            <p className="text-sm font-medium text-text-primary">
                                                {loginMethod === "email" ? "Email" : "Phone Number"}
                                            </p>
                                            <p className="text-xs text-text-muted">
                                                {loginMethod === "email"
                                                    ? userData?.email || "Your primary login method"
                                                    : userData?.phone || "Your primary login method"}
                                            </p>
                                        </div>
                                    </div>
                                    <span className="text-sm text-accent-light">Verified ✓</span>
                                </div>
                            </div>
                            <div className="bg-surface-dark/50 rounded-lg px-4 py-3">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-sm font-medium text-text-primary">Active Sessions</p>
                                        <p className="text-xs text-text-muted">1 session active</p>
                                    </div>
                                    <button className="text-xs text-danger hover:text-danger-light transition-colors flex items-center gap-1">
                                        <LogOut className="w-3.5 h-3.5" /> Sign out all
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === "platforms" && (
                        <div className="glass rounded-xl p-6 space-y-4">
                            <h3 className="font-semibold text-text-primary">Connected Platforms</h3>
                            {platformConfigs.map((platform) => {
                                const isConnected = connectedPlatformTypes.includes(platform.type);
                                const platformData = userData?.platforms?.find(p => p.type === platform.type);

                                return (
                                    <div key={platform.name} className="flex items-center justify-between bg-surface-dark/50 rounded-lg px-4 py-3">
                                        <div className="flex items-center gap-3">
                                            <div className={cn("w-10 h-10 rounded-lg bg-gradient-to-br flex items-center justify-center text-white font-bold", platform.color)}>
                                                {platform.icon}
                                            </div>
                                            <div>
                                                <p className="text-sm font-medium text-text-primary">{platform.name}</p>
                                                <p className="text-xs text-text-muted">
                                                    {isConnected
                                                        ? platformData?.accountName || platformData?.accountEmail || "Connected"
                                                        : "Not connected"}
                                                </p>
                                            </div>
                                        </div>
                                        {isConnected ? (
                                            <div className="flex items-center gap-2">
                                                <a
                                                    href={platform.connectUrl}
                                                    className="text-xs font-medium px-3 py-1.5 rounded-lg text-text-secondary bg-surface-hover hover:bg-surface-elevated border border-border-default transition-all flex items-center gap-1"
                                                >
                                                    <RefreshCw className="w-3 h-3" />
                                                    Reconnect
                                                </a>
                                                <button
                                                    onClick={() => handleDisconnect(platformData!.id, platform.name)}
                                                    disabled={disconnecting === platformData?.id}
                                                    className="text-xs font-medium px-3 py-1.5 rounded-lg text-danger hover:text-danger-light bg-danger/5 hover:bg-danger/10 border border-danger/20 transition-all flex items-center gap-1 disabled:opacity-50"
                                                >
                                                    {disconnecting === platformData?.id ? (
                                                        <Loader2 className="w-3 h-3 animate-spin" />
                                                    ) : (
                                                        <Unplug className="w-3 h-3" />
                                                    )}
                                                    Disconnect
                                                </button>
                                            </div>
                                        ) : (
                                            <a
                                                href={platform.connectUrl}
                                                className="text-xs font-medium px-4 py-2 rounded-lg text-brand bg-brand/10 hover:bg-brand/20 border border-brand/20 transition-all"
                                            >
                                                Connect
                                            </a>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
