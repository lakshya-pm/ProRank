"use client";

import { useState } from "react";
import {
    QrCode,
    Plus,
    Star,
    Eye,
    Download,
    Copy,
    ExternalLink,
    Loader2,
    X,
    ShoppingCart,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface QrItem {
    id: string;
    shortCode: string;
    locationName: string;
    totalScans: number;
    avgRating: number;
    positiveRedirects: number;
    privateFeedback: number;
    createdAt: string;
}

export default function MagicQrPage() {
    const [qrCodes] = useState<QrItem[]>([]);
    const [showCreate, setShowCreate] = useState(false);
    const [generating, setGenerating] = useState(false);

    const handleCreateQR = async () => {
        setGenerating(true);
        setTimeout(() => {
            setGenerating(false);
            setShowCreate(false);
        }, 2000);
    };

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-text-primary">Magic QR</h2>
                    <p className="text-text-secondary text-sm">Smart QR codes that filter reviews by sentiment</p>
                </div>
                <button
                    onClick={() => setShowCreate(true)}
                    className="flex items-center gap-2 bg-brand hover:bg-brand-deep text-white font-semibold px-5 py-2.5 rounded-xl transition-all"
                >
                    <Plus className="w-4 h-4" />
                    Generate QR
                </button>
            </div>

            {/* ═══════ HOW IT WORKS ═══════ */}
            <div className="glow-card glass rounded-xl p-6">
                <h3 className="font-semibold text-text-primary mb-4">How Magic QR Works</h3>
                <div className="grid md:grid-cols-3 gap-4">
                    {[
                        { step: "1", title: "Customer Scans", desc: "Place QR in your store. Customer scans and submits a rating." },
                        { step: "2", title: "Smart Filter", desc: "⭐ 1-3 stars → Private feedback sent to you. ⭐ 4-5 stars → Redirected to Google Reviews." },
                        { step: "3", title: "Reviews Grow", desc: "Only happy customers leave public reviews. Your rating goes up." },
                    ].map((item) => (
                        <div key={item.step} className="flex gap-3">
                            <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center shrink-0 text-white font-bold text-sm">
                                {item.step}
                            </div>
                            <div>
                                <h4 className="text-sm font-medium text-text-primary">{item.title}</h4>
                                <p className="text-xs text-text-muted mt-0.5">{item.desc}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* ═══════ STATS ═══════ */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="glass rounded-xl p-4">
                    <div className="text-2xl font-bold text-text-primary">{qrCodes.length}</div>
                    <div className="text-xs text-text-muted mt-1">QR Codes</div>
                </div>
                <div className="glass rounded-xl p-4">
                    <div className="text-2xl font-bold text-accent-light">0</div>
                    <div className="text-xs text-text-muted mt-1">Total Scans</div>
                </div>
                <div className="glass rounded-xl p-4">
                    <div className="text-2xl font-bold text-brand-light">0</div>
                    <div className="text-xs text-text-muted mt-1">Google Redirects</div>
                </div>
                <div className="glass rounded-xl p-4">
                    <div className="text-2xl font-bold text-warning-light">0</div>
                    <div className="text-xs text-text-muted mt-1">Private Feedback</div>
                </div>
            </div>

            {/* ═══════ EMPTY STATE ═══════ */}
            {qrCodes.length === 0 && (
                <div className="glass rounded-xl p-16 text-center">
                    <div className="w-20 h-20 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto mb-6">
                        <QrCode className="w-10 h-10 text-emerald-600" />
                    </div>
                    <h3 className="text-xl font-semibold text-text-primary mb-2">No QR Codes Yet</h3>
                    <p className="text-text-secondary max-w-md mx-auto mb-6">
                        Create your first Magic QR code to start filtering reviews and growing your Google rating.
                    </p>
                    <button
                        onClick={() => setShowCreate(true)}
                        className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-8 py-3.5 rounded-xl transition-all shadow-md shadow-emerald-200"
                    >
                        <QrCode className="w-5 h-5" />
                        Create Magic QR
                    </button>
                </div>
            )}

            {/* ═══════ QR LIST ═══════ */}
            {qrCodes.length > 0 && (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {qrCodes.map((qr) => (
                        <div key={qr.id} className="glass rounded-xl p-5 space-y-3">
                            <div className="w-full aspect-square bg-white rounded-lg flex items-center justify-center p-4">
                                <QrCode className="w-24 h-24 text-gray-800" />
                            </div>
                            <h4 className="font-medium text-text-primary text-sm">{qr.locationName}</h4>
                            <div className="grid grid-cols-2 gap-2 text-xs">
                                <div className="text-text-muted">Scans: <span className="text-text-primary font-medium">{qr.totalScans}</span></div>
                                <div className="text-text-muted">Avg: <span className="text-warning-light font-medium">{qr.avgRating}★</span></div>
                            </div>
                            <div className="flex gap-2">
                                <button className="flex-1 flex items-center justify-center gap-1 glass text-text-secondary hover:text-text-primary text-xs py-2 rounded-lg transition-colors">
                                    <Download className="w-3.5 h-3.5" /> Download
                                </button>
                                <button className="flex-1 flex items-center justify-center gap-1 glass text-text-secondary hover:text-text-primary text-xs py-2 rounded-lg transition-colors">
                                    <Copy className="w-3.5 h-3.5" /> Copy Link
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* ═══════ CREATE MODAL ═══════ */}
            {showCreate && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setShowCreate(false)} />
                    <div className="relative glass-elevated rounded-2xl w-full max-w-md p-6 space-y-6">
                        <div className="flex items-center justify-between">
                            <h3 className="text-lg font-semibold text-text-primary">Create Magic QR</h3>
                            <button onClick={() => setShowCreate(false)} className="p-2 rounded-lg hover:bg-surface-hover text-text-muted">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="space-y-4">
                            <div>
                                <label className="text-sm font-medium text-text-secondary block mb-2">Select Location</label>
                                <select className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-900 focus:border-emerald-500 outline-none transition-all">
                                    <option>Connect a platform first</option>
                                </select>
                            </div>

                            <p className="text-xs text-text-muted">
                                Customers who rate 1-3 stars will submit private feedback. 4-5 star ratings get redirected to your Google listing.
                            </p>
                        </div>

                        <button
                            onClick={handleCreateQR}
                            disabled={generating}
                            className="w-full flex items-center justify-center gap-2 bg-brand hover:bg-brand-deep text-white font-semibold py-3 rounded-xl transition-all disabled:opacity-50"
                        >
                            {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <QrCode className="w-4 h-4" />}
                            {generating ? "Generating..." : "Generate QR Code"}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
