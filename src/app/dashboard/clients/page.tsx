"use client";

import { useState, useEffect } from "react";
import {
    Users,
    Plus,
    Search,
    Coins,
    FileText,
    MapPin,
    MoreVertical,
    Loader2,
    X,
    ArrowRightLeft,
    Building2,
    Phone,
    Mail,
    CheckCircle2,
    AlertCircle,
    Trash2,
} from "lucide-react";
import { cn, formatCoins } from "@/lib/utils";
import { useUser } from "../layout";

interface Client {
    id: string;
    name: string | null;
    phone: string;
    email: string | null;
    businessName: string | null;
    city: string | null;
    coinBalance: number;
    isActive: boolean;
    createdAt: string;
    _count: {
        posts: number;
        platforms: number;
    };
}

export default function ClientsPage() {
    const user = useUser();
    const [clients, setClients] = useState<Client[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [showAddModal, setShowAddModal] = useState(false);
    const [showTransferModal, setShowTransferModal] = useState(false);
    const [selectedClient, setSelectedClient] = useState<Client | null>(null);

    // Add client form
    const [newClient, setNewClient] = useState({ name: "", phone: "", email: "", businessName: "", city: "" });
    const [addLoading, setAddLoading] = useState(false);
    const [addError, setAddError] = useState("");

    // Transfer form
    const [transferCoins, setTransferCoins] = useState(100);
    const [transferLoading, setTransferLoading] = useState(false);
    const [transferMsg, setTransferMsg] = useState("");

    useEffect(() => { fetchClients(); }, []);

    const fetchClients = async () => {
        try {
            const res = await fetch("/api/franchise/clients");
            const data = await res.json();
            if (data.success) setClients(data.clients);
        } catch { /* */ } finally { setLoading(false); }
    };

    const handleAddClient = async () => {
        if (!newClient.phone) { setAddError("Phone is required"); return; }
        setAddLoading(true);
        setAddError("");
        try {
            const res = await fetch("/api/franchise/clients", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(newClient),
            });
            const data = await res.json();
            if (data.success) {
                setShowAddModal(false);
                setNewClient({ name: "", phone: "", email: "", businessName: "", city: "" });
                fetchClients();
            } else {
                setAddError(data.error);
            }
        } catch { setAddError("Network error"); } finally { setAddLoading(false); }
    };

    const handleTransfer = async () => {
        if (!selectedClient || transferCoins <= 0) return;
        setTransferLoading(true);
        setTransferMsg("");
        try {
            const res = await fetch("/api/franchise/transfer-coins", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ clientId: selectedClient.id, coins: transferCoins }),
            });
            const data = await res.json();
            if (data.success) {
                setTransferMsg(`✅ Transferred ${transferCoins} coins!`);
                fetchClients();
                setTimeout(() => { setShowTransferModal(false); setTransferMsg(""); }, 1500);
            } else {
                setTransferMsg(`❌ ${data.error}`);
            }
        } catch { setTransferMsg("❌ Network error"); } finally { setTransferLoading(false); }
    };

    const handleRemoveClient = async (clientId: string) => {
        if (!confirm("Remove this client from your franchise?")) return;
        try {
            await fetch(`/api/franchise/clients?id=${clientId}`, { method: "DELETE" });
            setClients((prev) => prev.filter((c) => c.id !== clientId));
        } catch { /* */ }
    };

    const filtered = clients.filter((c) => {
        const q = searchQuery.toLowerCase();
        return (
            (c.name?.toLowerCase().includes(q)) ||
            c.phone.includes(q) ||
            (c.businessName?.toLowerCase().includes(q)) ||
            (c.city?.toLowerCase().includes(q))
        );
    });

    if (user?.role !== "FRANCHISE" && user?.role !== "ADMIN") {
        return (
            <div className="p-8 text-center">
                <AlertCircle className="w-12 h-12 text-amber-400 mx-auto mb-4" />
                <h2 className="text-xl font-bold text-text-primary mb-2">Franchise Access Required</h2>
                <p className="text-text-secondary">This page is only available for franchise partners.</p>
            </div>
        );
    }

    return (
        <div className="p-6 max-w-7xl mx-auto space-y-6">
            {/* Header */}
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-text-primary flex items-center gap-2">
                        <Users className="w-6 h-6 text-brand" />
                        My Clients
                    </h1>
                    <p className="text-text-secondary text-sm mt-1">
                        Managing {clients.length} client{clients.length !== 1 ? "s" : ""}
                    </p>
                </div>
                <button
                    onClick={() => setShowAddModal(true)}
                    className="flex items-center gap-2 bg-brand hover:bg-brand-deep text-white font-medium px-5 py-2.5 rounded-xl transition-all"
                >
                    <Plus className="w-4 h-4" />
                    Add Client
                </button>
            </div>

            {/* Search */}
            <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
                <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search clients by name, phone, business..."
                    className="w-full pl-10 pr-4 py-2.5 bg-surface-card border border-border-subtle rounded-xl text-text-primary placeholder:text-text-muted focus:border-brand outline-none transition-all"
                />
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="glass rounded-xl p-4">
                    <p className="text-text-muted text-xs uppercase tracking-wider mb-1">Total Clients</p>
                    <p className="text-2xl font-bold text-text-primary">{clients.length}</p>
                </div>
                <div className="glass rounded-xl p-4">
                    <p className="text-text-muted text-xs uppercase tracking-wider mb-1">Active</p>
                    <p className="text-2xl font-bold text-emerald-400">{clients.filter((c) => c.isActive).length}</p>
                </div>
                <div className="glass rounded-xl p-4">
                    <p className="text-text-muted text-xs uppercase tracking-wider mb-1">Total Posts</p>
                    <p className="text-2xl font-bold text-emerald-600">{clients.reduce((s, c) => s + c._count.posts, 0)}</p>
                </div>
                <div className="glass rounded-xl p-4">
                    <p className="text-text-muted text-xs uppercase tracking-wider mb-1">Coins Distributed</p>
                    <p className="text-2xl font-bold text-amber-400">{formatCoins(clients.reduce((s, c) => s + c.coinBalance, 0))}</p>
                </div>
            </div>

            {/* Client Grid */}
            {loading ? (
                <div className="flex items-center justify-center py-16">
                    <Loader2 className="w-8 h-8 text-brand animate-spin" />
                </div>
            ) : filtered.length === 0 ? (
                <div className="glass rounded-xl p-16 text-center">
                    <Users className="w-12 h-12 text-text-muted mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-text-primary mb-2">
                        {searchQuery ? "No clients match your search" : "No clients yet"}
                    </h3>
                    <p className="text-text-secondary mb-4">
                        {searchQuery ? "Try a different search term" : "Add your first client to get started"}
                    </p>
                    {!searchQuery && (
                        <button onClick={() => setShowAddModal(true)} className="inline-flex items-center gap-2 bg-brand hover:bg-brand-deep text-white font-medium px-6 py-2.5 rounded-xl transition-all">
                            <Plus className="w-4 h-4" /> Add First Client
                        </button>
                    )}
                </div>
            ) : (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filtered.map((client) => (
                        <div key={client.id} className="glass rounded-xl p-5 hover:bg-surface-elevated/50 transition-all group border border-transparent hover:border-brand/20">
                            <div className="flex items-start justify-between mb-3">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-brand/10 border border-brand/20 flex items-center justify-center">
                                        <Building2 className="w-5 h-5 text-brand-light" />
                                    </div>
                                    <div>
                                        <h3 className="font-semibold text-text-primary text-sm">
                                            {client.businessName || client.name || "Unnamed"}
                                        </h3>
                                        <p className="text-xs text-text-muted">{client.phone}</p>
                                    </div>
                                </div>
                                <div className={cn("w-2 h-2 rounded-full mt-2", client.isActive ? "bg-emerald-400" : "bg-gray-300")} />
                            </div>

                            {client.city && (
                                <div className="flex items-center gap-1.5 text-xs text-text-secondary mb-3">
                                    <MapPin className="w-3 h-3" /> {client.city}
                                </div>
                            )}

                            <div className="grid grid-cols-3 gap-3 mb-4">
                                <div className="text-center bg-surface-elevated/30 rounded-lg py-2">
                                    <p className="text-lg font-bold text-text-primary">{client._count.posts}</p>
                                    <p className="text-[10px] text-text-muted">Posts</p>
                                </div>
                                <div className="text-center bg-surface-elevated/30 rounded-lg py-2">
                                    <p className="text-lg font-bold text-text-primary">{client._count.platforms}</p>
                                    <p className="text-[10px] text-text-muted">Platforms</p>
                                </div>
                                <div className="text-center bg-surface-elevated/30 rounded-lg py-2">
                                    <p className="text-lg font-bold text-amber-400">{formatCoins(client.coinBalance)}</p>
                                    <p className="text-[10px] text-text-muted">Coins</p>
                                </div>
                            </div>

                            <div className="flex gap-2">
                                <button
                                    onClick={() => { setSelectedClient(client); setShowTransferModal(true); }}
                                    className="flex-1 flex items-center justify-center gap-1.5 text-xs font-medium py-2 rounded-lg border border-brand/30 text-brand-light hover:bg-brand/10 transition-all"
                                >
                                    <Coins className="w-3.5 h-3.5" /> Top Up
                                </button>
                                <button
                                    onClick={() => handleRemoveClient(client.id)}
                                    className="flex items-center justify-center gap-1.5 text-xs font-medium px-3 py-2 rounded-lg border border-red-500/20 text-red-400 hover:bg-red-500/10 transition-all"
                                >
                                    <Trash2 className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* ═══════ ADD CLIENT MODAL ═══════ */}
            {showAddModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
                    <div className="bg-surface-card border border-border-subtle rounded-2xl p-6 w-full max-w-md mx-4 space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="text-lg font-bold text-text-primary">Add Client</h3>
                            <button onClick={() => setShowAddModal(false)} className="p-1.5 rounded-lg hover:bg-surface-hover text-text-muted"><X className="w-5 h-5" /></button>
                        </div>

                        {addError && (
                            <div className="bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2 text-red-400 text-sm">{addError}</div>
                        )}

                        <div className="space-y-3">
                            <input
                                type="text"
                                value={newClient.businessName}
                                onChange={(e) => setNewClient({ ...newClient, businessName: e.target.value })}
                                placeholder="Business Name"
                                className="w-full bg-surface-elevated border border-border-subtle rounded-xl px-4 py-2.5 text-text-primary placeholder:text-text-muted focus:border-brand outline-none"
                            />
                            <div className="grid grid-cols-2 gap-3">
                                <input
                                    type="text"
                                    value={newClient.name}
                                    onChange={(e) => setNewClient({ ...newClient, name: e.target.value })}
                                    placeholder="Contact Name"
                                    className="bg-surface-elevated border border-border-subtle rounded-xl px-4 py-2.5 text-text-primary placeholder:text-text-muted focus:border-brand outline-none"
                                />
                                <input
                                    type="tel"
                                    value={newClient.phone}
                                    onChange={(e) => setNewClient({ ...newClient, phone: e.target.value })}
                                    placeholder="Phone *"
                                    className="bg-surface-elevated border border-border-subtle rounded-xl px-4 py-2.5 text-text-primary placeholder:text-text-muted focus:border-brand outline-none"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <input
                                    type="email"
                                    value={newClient.email}
                                    onChange={(e) => setNewClient({ ...newClient, email: e.target.value })}
                                    placeholder="Email"
                                    className="bg-surface-elevated border border-border-subtle rounded-xl px-4 py-2.5 text-text-primary placeholder:text-text-muted focus:border-brand outline-none"
                                />
                                <input
                                    type="text"
                                    value={newClient.city}
                                    onChange={(e) => setNewClient({ ...newClient, city: e.target.value })}
                                    placeholder="City"
                                    className="bg-surface-elevated border border-border-subtle rounded-xl px-4 py-2.5 text-text-primary placeholder:text-text-muted focus:border-brand outline-none"
                                />
                            </div>
                        </div>

                        <button
                            onClick={handleAddClient}
                            disabled={addLoading}
                            className="w-full flex items-center justify-center gap-2 bg-brand hover:bg-brand-deep disabled:opacity-50 text-white font-medium py-3 rounded-xl transition-all"
                        >
                            {addLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                            Add Client
                        </button>
                    </div>
                </div>
            )}

            {/* ═══════ TRANSFER COINS MODAL ═══════ */}
            {showTransferModal && selectedClient && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
                    <div className="bg-surface-card border border-border-subtle rounded-2xl p-6 w-full max-w-sm mx-4 space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="text-lg font-bold text-text-primary">Transfer Coins</h3>
                            <button onClick={() => { setShowTransferModal(false); setTransferMsg(""); }} className="p-1.5 rounded-lg hover:bg-surface-hover text-text-muted"><X className="w-5 h-5" /></button>
                        </div>

                        <p className="text-sm text-text-secondary">
                            To: <span className="text-text-primary font-medium">{selectedClient.businessName || selectedClient.name || selectedClient.phone}</span>
                        </p>
                        <p className="text-xs text-text-muted">Current balance: {formatCoins(selectedClient.coinBalance)} coins</p>

                        <div>
                            <label className="text-sm font-medium text-text-secondary block mb-2">Coins to Transfer</label>
                            <input
                                type="number"
                                min={1}
                                value={transferCoins}
                                onChange={(e) => setTransferCoins(Number(e.target.value))}
                                className="w-full bg-surface-elevated border border-border-subtle rounded-xl px-4 py-3 text-text-primary focus:border-brand outline-none text-lg font-bold text-center"
                            />
                            <div className="flex gap-2 mt-2">
                                {[50, 100, 250, 500].map((v) => (
                                    <button key={v} onClick={() => setTransferCoins(v)} className="flex-1 text-xs py-1.5 rounded-lg border border-border-subtle text-text-muted hover:border-brand/30 hover:text-brand-light transition-all">
                                        {v}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {transferMsg && (
                            <div className={cn("rounded-lg px-3 py-2 text-sm", transferMsg.startsWith("✅") ? "bg-emerald-500/10 text-emerald-400" : "bg-red-500/10 text-red-400")}>
                                {transferMsg}
                            </div>
                        )}

                        <button
                            onClick={handleTransfer}
                            disabled={transferLoading || transferCoins <= 0}
                            className="w-full flex items-center justify-center gap-2 bg-brand hover:bg-brand-deep disabled:opacity-50 text-white font-medium py-3 rounded-xl transition-all"
                        >
                            {transferLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRightLeft className="w-4 h-4" />}
                            Transfer {formatCoins(transferCoins)} Coins
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
