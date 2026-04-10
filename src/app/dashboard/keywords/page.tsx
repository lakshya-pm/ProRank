"use client";

import { useState, useEffect } from "react";
import {
    Search,
    Plus,
    TrendingUp,
    BarChart3,
    X,
    Loader2,
    Trash2,
    Inbox,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface KeywordItem {
    id: string;
    keyword: string;
    searchVolume: number | null;
    competition: string | null;
}

export default function KeywordsPage() {
    const [keywords, setKeywords] = useState<KeywordItem[]>([]);
    const [newKeyword, setNewKeyword] = useState("");
    const [showAdd, setShowAdd] = useState(false);
    const [loading, setLoading] = useState(true);
    const [adding, setAdding] = useState(false);

    // Fetch keywords from API
    useEffect(() => {
        async function fetchKeywords() {
            try {
                const res = await fetch("/api/keywords");
                const data = await res.json();
                if (data.success) {
                    setKeywords(data.keywords || []);
                }
            } catch (err) {
                console.error("Failed to fetch keywords:", err);
            } finally {
                setLoading(false);
            }
        }
        fetchKeywords();
    }, []);

    const handleAddKeyword = async () => {
        if (!newKeyword.trim()) return;
        setAdding(true);
        try {
            const res = await fetch("/api/keywords", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ keyword: newKeyword.trim() }),
            });
            const data = await res.json();
            if (data.success && data.keyword) {
                setKeywords((prev) => [...prev, data.keyword]);
                setNewKeyword("");
                setShowAdd(false);
            }
        } catch (err) {
            console.error("Failed to add keyword:", err);
        } finally {
            setAdding(false);
        }
    };

    const handleDeleteKeyword = async (id: string) => {
        try {
            await fetch(`/api/keywords?id=${id}`, { method: "DELETE" });
            setKeywords((prev) => prev.filter((k) => k.id !== id));
        } catch (err) {
            console.error("Failed to delete keyword:", err);
        }
    };

    const compColors: Record<string, string> = {
        HIGH: "bg-danger/15 text-danger-light border border-danger/30",
        MEDIUM: "bg-warning/15 text-warning-light border border-warning/30",
        LOW: "bg-accent/15 text-accent-light border border-accent/30",
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <Loader2 className="w-8 h-8 animate-spin text-brand" />
            </div>
        );
    }

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-text-primary">Keywords</h2>
                    <p className="text-text-secondary text-sm">Track keywords for better local SEO</p>
                </div>
                <button
                    onClick={() => setShowAdd(!showAdd)}
                    className="flex items-center gap-2 bg-brand hover:bg-brand-deep text-white font-semibold px-5 py-2.5 rounded-xl transition-all"
                >
                    <Plus className="w-4 h-4" />
                    Add Keyword
                </button>
            </div>

            {/* ═══════ ADD KEYWORD ═══════ */}
            {showAdd && (
                <div className="glass rounded-xl p-4 flex gap-3">
                    <input
                        type="text"
                        value={newKeyword}
                        onChange={(e) => setNewKeyword(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleAddKeyword()}
                        placeholder="Enter keyword to track..."
                        className="flex-1 bg-surface-card border border-border-default rounded-lg px-4 py-2.5 text-text-primary placeholder:text-text-muted focus:border-brand outline-none transition-all"
                    />
                    <button
                        onClick={handleAddKeyword}
                        disabled={adding}
                        className="bg-brand hover:bg-brand-deep text-white font-medium px-6 py-2.5 rounded-lg transition-all disabled:opacity-50"
                    >
                        {adding ? <Loader2 className="w-4 h-4 animate-spin" /> : "Add"}
                    </button>
                    <button onClick={() => setShowAdd(false)} className="p-2.5 rounded-lg glass text-text-muted hover:text-text-primary">
                        <X className="w-5 h-5" />
                    </button>
                </div>
            )}

            {/* ═══════ STATS ═══════ */}
            <div className="grid grid-cols-3 gap-4">
                <div className="glass rounded-xl p-4">
                    <div className="text-2xl font-bold text-text-primary">{keywords.length}</div>
                    <div className="text-xs text-text-muted mt-1">Tracked Keywords</div>
                </div>
                <div className="glass rounded-xl p-4">
                    <div className="text-2xl font-bold text-accent-light">{keywords.filter((k) => k.competition === "LOW").length}</div>
                    <div className="text-xs text-text-muted mt-1">Low Competition</div>
                </div>
                <div className="glass rounded-xl p-4">
                    <div className="text-2xl font-bold text-brand-light font-mono">
                        {keywords.reduce((sum, k) => sum + (k.searchVolume || 0), 0).toLocaleString()}
                    </div>
                    <div className="text-xs text-text-muted mt-1">Total Search Volume</div>
                </div>
            </div>

            {/* ═══════ KEYWORD TABLE ═══════ */}
            {keywords.length === 0 ? (
                <div className="glass rounded-xl p-12 text-center">
                    <Inbox className="w-12 h-12 text-text-muted mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-text-primary mb-2">No Keywords Tracked</h3>
                    <p className="text-text-secondary text-sm max-w-md mx-auto">
                        Add keywords to track your local SEO performance. Click &quot;Add Keyword&quot; above to get started.
                    </p>
                </div>
            ) : (
                <div className="glass rounded-xl overflow-hidden">
                    <div className="grid grid-cols-12 gap-4 px-4 py-3 border-b border-border-subtle text-xs font-medium text-text-muted uppercase">
                        <div className="col-span-5">Keyword</div>
                        <div className="col-span-3">Search Volume</div>
                        <div className="col-span-3">Competition</div>
                        <div className="col-span-1"></div>
                    </div>
                    {keywords.map((kw) => (
                        <div key={kw.id} className="grid grid-cols-12 gap-4 items-center px-4 py-3 border-b border-border-subtle/50 hover:bg-surface-hover/50 transition-colors">
                            <div className="col-span-5 flex items-center gap-2">
                                <Search className="w-3.5 h-3.5 text-text-muted" />
                                <span className="text-sm text-text-primary font-medium">{kw.keyword}</span>
                            </div>
                            <div className="col-span-3">
                                <span className="text-sm text-text-secondary font-mono">{kw.searchVolume?.toLocaleString() || "—"}</span>
                            </div>
                            <div className="col-span-3">
                                {kw.competition && (
                                    <span className={cn("text-[10px] font-semibold px-2 py-0.5 rounded-full", compColors[kw.competition])}>
                                        {kw.competition}
                                    </span>
                                )}
                            </div>
                            <div className="col-span-1 flex justify-end">
                                <button
                                    onClick={() => handleDeleteKeyword(kw.id)}
                                    className="p-1 rounded text-text-muted hover:text-danger transition-colors"
                                >
                                    <Trash2 className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
