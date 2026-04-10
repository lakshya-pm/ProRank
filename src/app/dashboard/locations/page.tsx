"use client";

import { useState, useEffect } from "react";
import {
    MapPin, Plus, Building2, Star, FileText, Heart, Globe,
    ChevronRight, Loader2, MoreVertical, ExternalLink
} from "lucide-react";
import { cn } from "@/lib/utils";

interface LocationData {
    id: string;
    name: string;
    address: string;
    phone: string | null;
    website: string | null;
    isVerified: boolean;
    categories: string[];
    postCount: number;
    reviewCount: number;
    avgRating: number;
}

export default function LocationsPage() {
    const [locations, setLocations] = useState<LocationData[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchLocations();
    }, []);

    const fetchLocations = async () => {
        try {
            const res = await fetch("/api/locations");
            const data = await res.json();
            if (data.success) {
                setLocations(data.locations);
            }
        } catch {
            console.error("Failed to fetch locations");
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center py-32">
                <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-white flex items-center gap-3">
                        <MapPin className="w-7 h-7 text-emerald-600" />
                        Locations
                    </h1>
                    <p className="text-gray-500 mt-1">
                        Manage all your business branches from one place
                    </p>
                </div>
                <button className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium px-5 py-2.5 rounded-xl transition-all">
                    <Plus className="w-4 h-4" />
                    Add Location
                </button>
            </div>

            {/* Stats Row */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                    { label: "Total Locations", value: locations.length, icon: Building2, color: "text-emerald-600" },
                    { label: "Verified", value: locations.filter(l => l.isVerified).length, icon: Globe, color: "text-emerald-400" },
                    { label: "Total Reviews", value: locations.reduce((s, l) => s + l.reviewCount, 0), icon: Star, color: "text-yellow-400" },
                    { label: "Total Posts", value: locations.reduce((s, l) => s + l.postCount, 0), icon: FileText, color: "text-emerald-600" },
                ].map((stat) => (
                    <div key={stat.label} className="bg-white border border-gray-200 rounded-2xl p-5 backdrop-blur-sm">
                        <div className="flex items-center gap-2 mb-2">
                            <stat.icon className={cn("w-4 h-4", stat.color)} />
                            <span className="text-xs text-gray-500">{stat.label}</span>
                        </div>
                        <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
                    </div>
                ))}
            </div>

            {/* Location Cards */}
            {locations.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {locations.map((loc) => (
                        <div
                            key={loc.id}
                            className="bg-white border border-gray-200 rounded-2xl p-5 backdrop-blur-sm hover:border-emerald-200 transition-all group"
                        >
                            <div className="flex items-start justify-between mb-3">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center">
                                        <Building2 className="w-5 h-5 text-emerald-600" />
                                    </div>
                                    <div>
                                        <h3 className="text-white font-semibold text-sm">{loc.name}</h3>
                                        <p className="text-gray-400 text-xs">{loc.address || "No address"}</p>
                                    </div>
                                </div>
                                <button className="opacity-0 group-hover:opacity-100 transition-opacity p-1.5 rounded-lg hover:bg-gray-100">
                                    <MoreVertical className="w-4 h-4 text-gray-500" />
                                </button>
                            </div>

                            {/* Categories */}
                            {loc.categories.length > 0 && (
                                <div className="flex flex-wrap gap-1.5 mb-3">
                                    {loc.categories.slice(0, 3).map((cat, i) => (
                                        <span key={i} className="px-2 py-0.5 text-[10px] bg-gray-100 text-gray-500 rounded-full">
                                            {cat}
                                        </span>
                                    ))}
                                </div>
                            )}

                            {/* Stats Row */}
                            <div className="flex items-center gap-4 pt-3 border-t border-gray-100">
                                <div className="flex items-center gap-1.5">
                                    <Star className="w-3.5 h-3.5 text-yellow-400" />
                                    <span className="text-xs text-gray-600">{loc.avgRating || "—"}</span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <FileText className="w-3.5 h-3.5 text-emerald-600" />
                                    <span className="text-xs text-gray-600">{loc.postCount} posts</span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <Heart className="w-3.5 h-3.5 text-red-400" />
                                    <span className="text-xs text-gray-600">{loc.reviewCount} reviews</span>
                                </div>
                                {loc.isVerified && (
                                    <span className="ml-auto px-2 py-0.5 text-[10px] bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-full">
                                        Verified
                                    </span>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="text-center py-16">
                    <MapPin className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-xl font-semibold text-gray-500 mb-2">
                        No Locations Yet
                    </h3>
                    <p className="text-gray-400 max-w-md mx-auto mb-6">
                        Connect your Google Business Profile to import your locations, or add them manually.
                    </p>
                    <button className="flex items-center gap-2 bg-emerald-600 text-white font-medium px-6 py-2.5 rounded-xl mx-auto">
                        <Plus className="w-4 h-4" />
                        Add Your First Location
                    </button>
                </div>
            )}
        </div>
    );
}
