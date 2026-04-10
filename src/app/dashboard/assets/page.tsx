"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import {
    Image as ImageIcon,
    Upload,
    Trash2,
    Loader2,
    User,
    ShoppingBag,
    Shirt,
    Palette,
    Star,
    X,
} from "lucide-react";
import { cn } from "@/lib/utils";

const assetTypes = [
    { id: "CHARACTER", label: "Characters", icon: User, color: "from-emerald-500 to-emerald-600" },
    { id: "PRODUCT", label: "Products", icon: ShoppingBag, color: "from-teal-500 to-teal-600" },
    { id: "UNIFORM", label: "Uniforms", icon: Shirt, color: "from-emerald-600 to-emerald-700" },
    { id: "BACKGROUND", label: "Backgrounds", icon: ImageIcon, color: "from-amber-500 to-amber-600" },
    { id: "LOGO", label: "Logo", icon: Star, color: "from-emerald-400 to-emerald-500" },
];

interface Asset {
    id: string;
    type: string;
    name: string | null;
    url: string;
    createdAt: string;
}

export default function AssetsPage() {
    const [activeTab, setActiveTab] = useState("CHARACTER");
    const [uploading, setUploading] = useState(false);
    const [assets, setAssets] = useState<Asset[]>([]);
    const [loading, setLoading] = useState(true);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const fileRef = useRef<HTMLInputElement>(null);

    const fetchAssets = useCallback(async () => {
        try {
            const res = await fetch(`/api/assets?type=${activeTab}`);
            const data = await res.json();
            if (data.success) setAssets(data.assets);
        } catch (err) {
            console.error("Failed to fetch assets:", err);
        } finally {
            setLoading(false);
        }
    }, [activeTab]);

    useEffect(() => {
        setLoading(true);
        fetchAssets();
    }, [fetchAssets]);

    const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setUploading(true);
        try {
            // Convert to base64 data URL for storage
            const reader = new FileReader();
            reader.onload = async () => {
                const dataUrl = reader.result as string;
                const res = await fetch("/api/assets", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        type: activeTab,
                        name: file.name,
                        url: dataUrl,
                    }),
                });
                const data = await res.json();
                if (data.success) {
                    setAssets((prev) => [data.asset, ...prev]);
                }
                setUploading(false);
            };
            reader.readAsDataURL(file);
        } catch (err) {
            console.error("Upload failed:", err);
            setUploading(false);
        }
        // Reset file input
        if (fileRef.current) fileRef.current.value = "";
    };

    const handleDelete = async (id: string) => {
        setDeletingId(id);
        try {
            const res = await fetch("/api/assets", {
                method: "DELETE",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id }),
            });
            const data = await res.json();
            if (data.success) {
                setAssets((prev) => prev.filter((a) => a.id !== id));
            }
        } catch (err) {
            console.error("Delete failed:", err);
        } finally {
            setDeletingId(null);
        }
    };

    const filteredAssets = assets.filter((a) => a.type === activeTab);

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-text-primary">Assets</h2>
                    <p className="text-text-secondary text-sm">Upload images used in AI post generation</p>
                </div>
                <button
                    onClick={() => fileRef.current?.click()}
                    disabled={uploading}
                    className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-5 py-2.5 rounded-xl transition-all disabled:opacity-50"
                >
                    {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                    {uploading ? "Uploading..." : "Upload Asset"}
                </button>
                <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleUpload}
                />
            </div>

            {/* ═══════ ASSET TYPE TABS ═══════ */}
            <div className="flex gap-2 overflow-x-auto pb-2">
                {assetTypes.map((type) => (
                    <button
                        key={type.id}
                        onClick={() => setActiveTab(type.id)}
                        className={cn(
                            "flex items-center gap-2 px-4 py-2.5 rounded-xl border whitespace-nowrap text-sm font-medium transition-all",
                            activeTab === type.id
                                ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                                : "border-gray-200 bg-white text-gray-500 hover:text-gray-700 hover:border-gray-300"
                        )}
                    >
                        <type.icon className="w-4 h-4" />
                        {type.label}
                    </button>
                ))}
            </div>

            {/* ═══════ LOADING STATE ═══════ */}
            {loading && (
                <div className="flex items-center justify-center py-20">
                    <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
                </div>
            )}

            {/* ═══════ ASSETS GRID ═══════ */}
            {!loading && filteredAssets.length > 0 && (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {filteredAssets.map((asset) => (
                        <div key={asset.id} className="group relative bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all">
                            <div className="aspect-square bg-gray-50 flex items-center justify-center overflow-hidden">
                                <img
                                    src={asset.url}
                                    alt={asset.name || "Asset"}
                                    className="w-full h-full object-cover"
                                />
                            </div>
                            <div className="p-3 flex items-center justify-between">
                                <p className="text-xs text-gray-600 truncate flex-1">{asset.name || "Untitled"}</p>
                                <button
                                    onClick={() => handleDelete(asset.id)}
                                    disabled={deletingId === asset.id}
                                    className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-all"
                                >
                                    {deletingId === asset.id ? (
                                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    ) : (
                                        <Trash2 className="w-3.5 h-3.5" />
                                    )}
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* ═══════ EMPTY STATE ═══════ */}
            {!loading && filteredAssets.length === 0 && (
                <div className="bg-white border border-gray-200 rounded-xl p-16 text-center">
                    <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto mb-4">
                        <ImageIcon className="w-8 h-8 text-emerald-600" />
                    </div>
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">No {assetTypes.find((t) => t.id === activeTab)?.label} Yet</h3>
                    <p className="text-gray-500 max-w-md mx-auto mb-6">
                        Upload {activeTab.toLowerCase()} images that AI will use when generating your posts.
                    </p>
                    <button
                        onClick={() => fileRef.current?.click()}
                        className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium px-6 py-3 rounded-xl transition-all shadow-md shadow-emerald-200"
                    >
                        <Upload className="w-4 h-4" />
                        Upload {assetTypes.find((t) => t.id === activeTab)?.label}
                    </button>
                </div>
            )}
        </div>
    );
}
