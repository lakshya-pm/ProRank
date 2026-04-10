"use client";

import { useState, useEffect } from "react";
import {
    Plus,
    Sparkles,
    Send,
    Calendar,
    Clock,
    Image as ImageIcon,
    Hash,
    FileText,
    Loader2,
    X,
    CheckCircle2,
    AlertCircle,
    LayoutGrid,
    List,
    ChevronDown,
    Wand2,
    Download,
    RefreshCw,
    Trash2,
    Eye,
    Edit3,
    Copy,
    ExternalLink,
    Globe,
    Facebook,
    Instagram,
    MoreVertical,
    TrendingUp,
    Bot,
} from "lucide-react";
import { cn } from "@/lib/utils";
import ReactDOM from "react-dom";

type PostStatus = "ALL" | "DRAFT" | "PENDING" | "POSTED" | "SCHEDULED" | "FAILED";
type ViewMode = "grid" | "list";

interface PostItem {
    id: string;
    caption: string;
    imageUrl: string | null;
    platforms: string[];
    hashtags: string[];
    status: string;
    mode: string;
    createdAt: string;
    scheduledFor: string | null;
    postedAt: string | null;
}

const statusConfig: Record<string, { label: string; color: string; icon: typeof CheckCircle2 }> = {
    DRAFT: { label: "Draft", color: "bg-slate-100 text-slate-600 border-slate-200", icon: FileText },
    PENDING: { label: "Pending", color: "bg-amber-50 text-amber-700 border-amber-200", icon: Clock },
    APPROVED: { label: "Approved", color: "bg-blue-50 text-blue-700 border-blue-200", icon: CheckCircle2 },
    POSTED: { label: "Published", color: "bg-emerald-50 text-emerald-700 border-emerald-200", icon: CheckCircle2 },
    SCHEDULED: { label: "Scheduled", color: "bg-violet-50 text-violet-700 border-violet-200", icon: Calendar },
    FAILED: { label: "Failed", color: "bg-red-50 text-red-600 border-red-200", icon: AlertCircle },
};

const platformBadges: Record<string, { label: string; color: string; icon: string }> = {
    GOOGLE: { label: "Google", color: "bg-blue-50 text-blue-700", icon: "G" },
    FACEBOOK: { label: "Facebook", color: "bg-indigo-50 text-indigo-700", icon: "f" },
    INSTAGRAM: { label: "Instagram", color: "bg-pink-50 text-pink-700", icon: "📷" },
};

export default function PostsPage() {
    const [posts, setPosts] = useState<PostItem[]>([]);
    const [loading, setLoading] = useState(false);
    const [filter, setFilter] = useState<PostStatus>("ALL");
    const [viewMode, setViewMode] = useState<ViewMode>("grid");
    const [showCreateModal, setShowCreateModal] = useState(false);

    // AI Post Creation state
    const [prompt, setPrompt] = useState("");
    const [generating, setGenerating] = useState(false);
    const [generatedCaption, setGeneratedCaption] = useState("");
    const [generatedHashtags, setGeneratedHashtags] = useState<string[]>([]);
    const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>(["GOOGLE"]);
    const [scheduleDate, setScheduleDate] = useState("");

    // AI Image Generation state
    const [generatingImage, setGeneratingImage] = useState(false);
    const [generatedImageUrl, setGeneratedImageUrl] = useState("");
    const [imageError, setImageError] = useState("");

    // Post detail/view state
    const [selectedPost, setSelectedPost] = useState<PostItem | null>(null);
    const [deleting, setDeleting] = useState(false);
    const [copyFeedback, setCopyFeedback] = useState(false);

    // Open from URL query
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        if (params.get("action") === "new") {
            setShowCreateModal(true);
        }
    }, []);

    // Fetch posts on mount
    useEffect(() => {
        fetchPosts();
    }, []);

    const fetchPosts = async () => {
        try {
            const res = await fetch("/api/posts");
            const data = await res.json();
            if (data.success) setPosts(data.posts || []);
        } catch {
            // silently fail
        }
    };

    const handleGenerateCaption = async () => {
        if (!prompt.trim()) return;
        setGenerating(true);
        try {
            const res = await fetch("/api/posts/generate", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ prompt, platforms: selectedPlatforms }),
            });
            const data = await res.json();
            if (data.success) {
                setGeneratedCaption(data.caption);
                setGeneratedHashtags(data.hashtags || []);
            }
        } catch {
            // Handle error
        } finally {
            setGenerating(false);
        }
    };

    const handleGenerateImage = async () => {
        if (!prompt.trim() && !generatedCaption.trim()) return;
        setGeneratingImage(true);
        setImageError("");
        try {
            const res = await fetch("/api/posts/generate-image", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    prompt: prompt || generatedCaption,
                    businessName: "My Business",
                    style: "professional",
                }),
            });
            const data = await res.json();
            if (data.success && data.imageUrl) {
                setGeneratedImageUrl(data.imageUrl);
            } else {
                setImageError(data.error || "Image generation failed. Try again.");
            }
        } catch {
            setImageError("Failed to generate image. Check your connection.");
        } finally {
            setGeneratingImage(false);
        }
    };

    const handlePublish = async () => {
        if (!generatedCaption) return;
        setLoading(true);
        try {
            const res = await fetch("/api/posts/create", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    caption: generatedCaption,
                    platforms: selectedPlatforms,
                    hashtags: generatedHashtags,
                    prompt,
                    imageUrl: generatedImageUrl || null,
                    scheduledFor: scheduleDate || null,
                    status: scheduleDate ? "SCHEDULED" : "DRAFT",
                }),
            });
            const data = await res.json();
            if (data.success) {
                setShowCreateModal(false);
                resetForm();
                fetchPosts();
            }
        } catch {
            // Handle error
        } finally {
            setLoading(false);
        }
    };

    const resetForm = () => {
        setPrompt("");
        setGeneratedCaption("");
        setGeneratedHashtags([]);
        setGeneratedImageUrl("");
        setImageError("");
        setScheduleDate("");
    };

    const togglePlatform = (p: string) => {
        setSelectedPlatforms((prev) =>
            prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]
        );
    };

    const handleDeletePost = async (postId: string) => {
        setDeleting(true);
        try {
            const res = await fetch(`/api/posts?id=${postId}`, { method: "DELETE" });
            const data = await res.json();
            if (data.success) {
                setPosts((prev) => prev.filter((p) => p.id !== postId));
                setSelectedPost(null);
            }
        } catch {
            // Handle error
        } finally {
            setDeleting(false);
        }
    };

    const handleCopyCaption = (caption: string) => {
        navigator.clipboard.writeText(caption);
        setCopyFeedback(true);
        setTimeout(() => setCopyFeedback(false), 2000);
    };

    const filteredPosts = filter === "ALL" ? posts : posts.filter((p) => p.status === filter);
    const postCounts = {
        ALL: posts.length,
        DRAFT: posts.filter(p => p.status === "DRAFT").length,
        POSTED: posts.filter(p => p.status === "POSTED").length,
        FAILED: posts.filter(p => p.status === "FAILED").length,
        SCHEDULED: posts.filter(p => p.status === "SCHEDULED").length,
        PENDING: posts.filter(p => p.status === "PENDING").length,
    };

    // Portal-based modal for Create Post
    const renderCreateModal = () => {
        if (!showCreateModal) return null;

        const modal = (
            <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4" onClick={() => setShowCreateModal(false)}>
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" />
                <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto" style={{ zIndex: 10000 }} onClick={(e) => e.stopPropagation()}>
                    <div className="bg-white rounded-2xl shadow-2xl border border-gray-100">
                        {/* Modal header */}
                        <div className="sticky top-0 bg-white rounded-t-2xl border-b border-gray-100 px-6 py-4 flex items-center justify-between z-10">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-200">
                                    <Sparkles className="w-5 h-5 text-white" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-semibold text-gray-900">Create AI Post</h3>
                                    <p className="text-xs text-gray-500">Caption is free • Image costs 40 coins</p>
                                </div>
                            </div>
                            <button onClick={() => { setShowCreateModal(false); resetForm(); }} className="p-2 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="p-6 space-y-5">
                            {/* Platform selection */}
                            <div>
                                <label className="text-sm font-medium text-gray-700 block mb-2">Publish to</label>
                                <div className="flex gap-2 flex-wrap">
                                    {[
                                        { id: "GOOGLE", label: "Google", icon: "G", color: "from-blue-500 to-blue-600", ringColor: "ring-blue-300" },
                                        { id: "FACEBOOK", label: "Facebook", icon: "f", color: "from-blue-600 to-blue-700", ringColor: "ring-indigo-300" },
                                        { id: "INSTAGRAM", label: "Instagram", icon: "📷", color: "from-pink-500 to-purple-600", ringColor: "ring-pink-300" },
                                    ].map((p) => (
                                        <button
                                            key={p.id}
                                            onClick={() => togglePlatform(p.id)}
                                            className={cn(
                                                "flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 transition-all text-sm font-medium",
                                                selectedPlatforms.includes(p.id)
                                                    ? `border-emerald-400 bg-emerald-50 text-gray-900 ring-2 ${p.ringColor}`
                                                    : "border-gray-200 bg-white text-gray-500 hover:border-gray-300"
                                            )}
                                        >
                                            <span className={cn("w-6 h-6 rounded-md bg-gradient-to-br flex items-center justify-center text-white text-xs font-bold", p.color)}>
                                                {p.icon}
                                            </span>
                                            {p.label}
                                            {selectedPlatforms.includes(p.id) && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Prompt input */}
                            <div>
                                <label className="text-sm font-medium text-gray-700 block mb-2">What&apos;s your post about?</label>
                                <textarea
                                    value={prompt}
                                    onChange={(e) => setPrompt(e.target.value)}
                                    placeholder="e.g., Announce our new summer collection with vibrant colors..."
                                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-900 placeholder:text-gray-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 outline-none resize-none h-24 transition-all"
                                />
                            </div>

                            {/* Generate caption button */}
                            {!generatedCaption && (
                                <button
                                    onClick={handleGenerateCaption}
                                    disabled={generating || !prompt.trim()}
                                    className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-3.5 rounded-xl transition-all shadow-lg shadow-emerald-200"
                                >
                                    {generating ? (
                                        <><Loader2 className="w-5 h-5 animate-spin" /> Generating with Gemini AI...</>
                                    ) : (
                                        <><Sparkles className="w-5 h-5" /> Generate Caption</>
                                    )}
                                </button>
                            )}

                            {/* Generated content */}
                            {generatedCaption && (
                                <div className="space-y-4">
                                    {/* Caption */}
                                    <div>
                                        <div className="flex items-center justify-between mb-2">
                                            <label className="text-sm font-medium text-gray-700">Generated Caption</label>
                                            <button onClick={() => handleCopyCaption(generatedCaption)} className="flex items-center gap-1 text-xs text-gray-500 hover:text-emerald-600 transition-colors px-2 py-1 rounded-lg hover:bg-emerald-50">
                                                {copyFeedback ? <><CheckCircle2 className="w-3 h-3" /> Copied!</> : <><Copy className="w-3 h-3" /> Copy</>}
                                            </button>
                                        </div>
                                        <textarea
                                            value={generatedCaption}
                                            onChange={(e) => setGeneratedCaption(e.target.value)}
                                            className="w-full bg-gray-50 border border-emerald-200 rounded-xl px-4 py-3 text-gray-900 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 outline-none resize-none h-28 transition-all"
                                        />
                                    </div>

                                    {/* Hashtags */}
                                    {generatedHashtags.length > 0 && (
                                        <div>
                                            <label className="text-sm font-medium text-gray-700 block mb-2">
                                                <Hash className="w-3.5 h-3.5 inline" /> Hashtags
                                            </label>
                                            <div className="flex flex-wrap gap-2">
                                                {generatedHashtags.map((tag) => (
                                                    <span key={tag} className="text-xs px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium">
                                                        #{tag}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* AI Image Generation */}
                                    <div className="border border-gray-200 rounded-xl p-4 bg-gray-50/50">
                                        <div className="flex items-center justify-between mb-3">
                                            <label className="text-sm font-medium text-gray-700 flex items-center gap-2">
                                                <ImageIcon className="w-4 h-4 text-gray-400" />
                                                AI Generated Image
                                            </label>
                                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 border border-amber-200 text-amber-700 font-medium">
                                                40 coins
                                            </span>
                                        </div>

                                        {generatedImageUrl ? (
                                            <div className="space-y-3">
                                                <div className="relative rounded-xl overflow-hidden border border-gray-200">
                                                    <img src={generatedImageUrl} alt="AI Generated" className="w-full max-h-64 object-contain bg-white" />
                                                    <button
                                                        onClick={() => setGeneratedImageUrl("")}
                                                        className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/60 hover:bg-black/80 text-white transition-colors"
                                                    >
                                                        <X className="w-4 h-4" />
                                                    </button>
                                                </div>
                                                <button
                                                    onClick={handleGenerateImage}
                                                    disabled={generatingImage}
                                                    className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg border border-gray-200 text-gray-600 hover:text-emerald-700 hover:border-emerald-300 hover:bg-emerald-50 transition-all text-sm"
                                                >
                                                    <RefreshCw className={cn("w-4 h-4", generatingImage && "animate-spin")} />
                                                    Regenerate Image (40 coins)
                                                </button>
                                            </div>
                                        ) : (
                                            <div>
                                                <button
                                                    onClick={handleGenerateImage}
                                                    disabled={generatingImage}
                                                    className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-white border border-gray-200 hover:border-emerald-300 text-gray-600 hover:text-emerald-700 hover:bg-emerald-50 font-medium transition-all disabled:opacity-50"
                                                >
                                                    {generatingImage ? (
                                                        <><Loader2 className="w-4 h-4 animate-spin" /> Generating Image...</>
                                                    ) : (
                                                        <><Wand2 className="w-4 h-4" /> Generate AI Image</>
                                                    )}
                                                </button>
                                                {imageError && (
                                                    <p className="text-red-500 text-xs mt-2 flex items-center gap-1">
                                                        <AlertCircle className="w-3 h-3" />
                                                        {imageError}
                                                    </p>
                                                )}
                                            </div>
                                        )}
                                    </div>

                                    {/* Schedule */}
                                    <div>
                                        <label className="text-sm font-medium text-gray-700 block mb-2">
                                            <Clock className="w-3.5 h-3.5 inline" /> Schedule (optional)
                                        </label>
                                        <input
                                            type="datetime-local"
                                            value={scheduleDate}
                                            onChange={(e) => setScheduleDate(e.target.value)}
                                            className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3 text-gray-900 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 outline-none transition-all"
                                        />
                                    </div>

                                    {/* Actions */}
                                    <div className="flex gap-3 pt-2">
                                        <button
                                            onClick={handlePublish}
                                            disabled={loading}
                                            className="flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-semibold py-3 rounded-xl transition-all disabled:opacity-50 shadow-lg shadow-emerald-200"
                                        >
                                            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                                            {scheduleDate ? "Schedule Post" : "Save as Draft"}
                                        </button>
                                        <button
                                            onClick={() => { setGeneratedCaption(""); setGeneratedHashtags([]); setGeneratedImageUrl(""); }}
                                            className="px-5 py-3 rounded-xl border border-gray-200 text-gray-500 hover:text-gray-700 hover:border-gray-300 transition-all"
                                        >
                                            <RefreshCw className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        );

        if (typeof document !== "undefined") {
            return ReactDOM.createPortal(modal, document.body);
        }
        return modal;
    };

    // Portal-based detail modal
    const renderDetailModal = () => {
        if (!selectedPost || typeof document === "undefined") return null;

        const statusMeta = statusConfig[selectedPost.status] || statusConfig.DRAFT;
        const StatusIcon = statusMeta.icon;

        return ReactDOM.createPortal(
            <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4" onClick={() => setSelectedPost(null)}>
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" />
                <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto" style={{ zIndex: 10000 }} onClick={(e) => e.stopPropagation()}>
                    <div className="bg-white rounded-2xl shadow-2xl border border-gray-100">
                        {/* Header */}
                        <div className="sticky top-0 bg-white rounded-t-2xl border-b border-gray-100 px-6 py-4 flex items-center justify-between z-10">
                            <div className="flex items-center gap-3">
                                <div className="flex items-center gap-2">
                                    {selectedPost.platforms.map((p) => {
                                        const badge = platformBadges[p];
                                        return badge ? (
                                            <span key={p} className={cn("text-xs font-medium px-2.5 py-1 rounded-lg", badge.color)}>
                                                {badge.label}
                                            </span>
                                        ) : null;
                                    })}
                                </div>
                                <span className={cn("text-xs font-medium px-2.5 py-1 rounded-lg border flex items-center gap-1", statusMeta.color)}>
                                    <StatusIcon className="w-3 h-3" />
                                    {statusMeta.label}
                                </span>
                                {selectedPost.mode === "AUTO" && (
                                    <span className="text-[10px] font-medium px-2 py-0.5 rounded-lg bg-violet-50 text-violet-600 border border-violet-200 flex items-center gap-1">
                                        <Bot className="w-3 h-3" /> Agent
                                    </span>
                                )}
                            </div>
                            <button onClick={() => setSelectedPost(null)} className="p-2 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="p-6 space-y-5">
                            {/* Image */}
                            {selectedPost.imageUrl && (
                                <div className="rounded-xl overflow-hidden border border-gray-100">
                                    <img src={selectedPost.imageUrl} alt="Post" className="w-full max-h-80 object-contain bg-gray-50" />
                                </div>
                            )}

                            {/* Caption */}
                            <div>
                                <div className="flex items-center justify-between mb-2">
                                    <label className="text-sm font-medium text-gray-700">Caption</label>
                                    <button
                                        onClick={() => handleCopyCaption(selectedPost.caption)}
                                        className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-emerald-600 transition-colors px-2 py-1 rounded-lg hover:bg-emerald-50"
                                    >
                                        {copyFeedback ? <><CheckCircle2 className="w-3 h-3" /> Copied!</> : <><Copy className="w-3 h-3" /> Copy</>}
                                    </button>
                                </div>
                                <div className="bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-gray-800 text-sm leading-relaxed whitespace-pre-wrap">
                                    {selectedPost.caption}
                                </div>
                            </div>

                            {/* Hashtags */}
                            {selectedPost.hashtags && selectedPost.hashtags.length > 0 && (
                                <div>
                                    <label className="text-sm font-medium text-gray-700 block mb-2">
                                        <Hash className="w-3.5 h-3.5 inline" /> Hashtags
                                    </label>
                                    <div className="flex flex-wrap gap-2">
                                        {selectedPost.hashtags.map((tag) => (
                                            <span key={tag} className="text-xs px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium">
                                                #{tag}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Timeline */}
                            <div className="bg-gray-50 rounded-xl p-4 space-y-2">
                                <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Timeline</h4>
                                <div className="flex items-center gap-2 text-sm text-gray-600">
                                    <Calendar className="w-4 h-4 text-gray-400" />
                                    <span>Created: {new Date(selectedPost.createdAt).toLocaleString()}</span>
                                </div>
                                {selectedPost.scheduledFor && (
                                    <div className="flex items-center gap-2 text-sm text-gray-600">
                                        <Clock className="w-4 h-4 text-violet-400" />
                                        <span>Scheduled: {new Date(selectedPost.scheduledFor).toLocaleString()}</span>
                                    </div>
                                )}
                                {selectedPost.postedAt && (
                                    <div className="flex items-center gap-2 text-sm text-emerald-600">
                                        <CheckCircle2 className="w-4 h-4" />
                                        <span>Published: {new Date(selectedPost.postedAt).toLocaleString()}</span>
                                    </div>
                                )}
                            </div>

                            {/* Actions */}
                            <div className="flex gap-3 pt-2 border-t border-gray-100">
                                <button
                                    onClick={() => {
                                        setGeneratedCaption(selectedPost.caption);
                                        setGeneratedHashtags(selectedPost.hashtags || []);
                                        setGeneratedImageUrl(selectedPost.imageUrl || "");
                                        setSelectedPlatforms(selectedPost.platforms);
                                        setSelectedPost(null);
                                        setShowCreateModal(true);
                                    }}
                                    className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border border-emerald-200 text-emerald-600 hover:bg-emerald-50 transition-all text-sm font-medium"
                                >
                                    <Edit3 className="w-4 h-4" />
                                    Edit & Repost
                                </button>
                                <button
                                    onClick={() => handleDeletePost(selectedPost.id)}
                                    disabled={deleting}
                                    className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-red-200 text-red-500 hover:bg-red-50 transition-all text-sm font-medium disabled:opacity-50"
                                >
                                    {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                                    Delete
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>,
            document.body
        );
    };

    return (
        <div className="space-y-6 animate-fade-in">
            {/* ═══════ HEADER ═══════ */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900">Posts</h2>
                    <p className="text-gray-500 text-sm mt-0.5">
                        {posts.length} total • {postCounts.POSTED} published • {postCounts.DRAFT} drafts
                    </p>
                </div>
                <button
                    onClick={() => setShowCreateModal(true)}
                    className="flex items-center gap-2 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-semibold px-5 py-2.5 rounded-xl transition-all shadow-lg shadow-emerald-200 hover:shadow-xl hover:shadow-emerald-300 hover:-translate-y-0.5"
                >
                    <Sparkles className="w-4 h-4" />
                    Create AI Post
                </button>
            </div>

            {/* ═══════ FILTER & VIEW CONTROLS ═══════ */}
            <div className="flex items-center justify-between gap-4 flex-wrap">
                <div className="flex items-center gap-1 bg-white rounded-xl p-1 border border-gray-200 shadow-sm">
                    {(["ALL", "POSTED", "DRAFT", "SCHEDULED", "FAILED"] as PostStatus[]).map((s) => (
                        <button
                            key={s}
                            onClick={() => setFilter(s)}
                            className={cn(
                                "px-3 py-1.5 rounded-lg text-xs font-medium transition-all",
                                filter === s
                                    ? "bg-emerald-50 text-emerald-700 shadow-sm"
                                    : "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
                            )}
                        >
                            {s === "ALL" ? "All" : statusConfig[s]?.label || s}
                            {postCounts[s] > 0 && (
                                <span className={cn(
                                    "ml-1 text-[10px] px-1.5 py-0.5 rounded-full",
                                    filter === s ? "bg-emerald-200/50 text-emerald-700" : "bg-gray-100 text-gray-500"
                                )}>
                                    {postCounts[s]}
                                </span>
                            )}
                        </button>
                    ))}
                </div>
                <div className="flex items-center gap-1 bg-white rounded-lg p-1 border border-gray-200 shadow-sm">
                    <button
                        onClick={() => setViewMode("grid")}
                        className={cn("p-1.5 rounded-md transition-all", viewMode === "grid" ? "bg-emerald-50 text-emerald-600" : "text-gray-400 hover:text-gray-600")}
                    >
                        <LayoutGrid className="w-4 h-4" />
                    </button>
                    <button
                        onClick={() => setViewMode("list")}
                        className={cn("p-1.5 rounded-md transition-all", viewMode === "list" ? "bg-emerald-50 text-emerald-600" : "text-gray-400 hover:text-gray-600")}
                    >
                        <List className="w-4 h-4" />
                    </button>
                </div>
            </div>

            {/* ═══════ EMPTY STATE ═══════ */}
            {filteredPosts.length === 0 && (
                <div className="bg-white rounded-2xl border border-gray-200 p-16 text-center shadow-sm">
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-100 to-teal-100 flex items-center justify-center mx-auto mb-4">
                        <FileText className="w-8 h-8 text-emerald-600" />
                    </div>
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">No posts yet</h3>
                    <p className="text-gray-500 mb-6 max-w-sm mx-auto">Create your first AI-powered post to start building your online presence</p>
                    <button
                        onClick={() => setShowCreateModal(true)}
                        className="inline-flex items-center gap-2 bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-medium px-6 py-3 rounded-xl transition-all shadow-lg shadow-emerald-200 hover:shadow-xl"
                    >
                        <Plus className="w-4 h-4" />
                        Create First Post
                    </button>
                </div>
            )}

            {/* ═══════ POST GRID ═══════ */}
            {filteredPosts.length > 0 && (
                <div className={cn(
                    viewMode === "grid" ? "grid md:grid-cols-2 lg:grid-cols-3 gap-4" : "space-y-3"
                )}>
                    {filteredPosts.map((post) => {
                        const statusMeta = statusConfig[post.status] || statusConfig.DRAFT;
                        const StatusIcon = statusMeta.icon;

                        return viewMode === "grid" ? (
                            // ── Grid Card ──
                            <div
                                key={post.id}
                                onClick={() => setSelectedPost(post)}
                                className="bg-white rounded-xl border border-gray-200 overflow-hidden hover:border-emerald-300 hover:shadow-lg hover:shadow-emerald-100/50 transition-all cursor-pointer group"
                            >
                                {post.imageUrl && (
                                    <div className="aspect-video bg-gray-50 overflow-hidden">
                                        <img src={post.imageUrl} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                                    </div>
                                )}
                                <div className="p-4">
                                    <div className="flex items-center gap-1.5 mb-2.5 flex-wrap">
                                        {post.platforms.map((p) => {
                                            const badge = platformBadges[p];
                                            return badge ? (
                                                <span key={p} className={cn("text-[10px] font-medium px-2 py-0.5 rounded-md", badge.color)}>
                                                    {badge.label}
                                                </span>
                                            ) : null;
                                        })}
                                        <span className={cn("text-[10px] font-medium px-2 py-0.5 rounded-md border flex items-center gap-0.5", statusMeta.color)}>
                                            <StatusIcon className="w-3 h-3" />
                                            {statusMeta.label}
                                        </span>
                                        {post.mode === "AUTO" && (
                                            <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-md bg-violet-50 text-violet-600 flex items-center gap-0.5">
                                                <Bot className="w-3 h-3" />
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-sm text-gray-700 line-clamp-3 leading-relaxed">{post.caption}</p>
                                    <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100">
                                        <p className="text-xs text-gray-400">
                                            {new Date(post.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                                        </p>
                                        <div className="flex items-center gap-1 text-xs text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <Eye className="w-3 h-3" /> View
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            // ── List Row ──
                            <div
                                key={post.id}
                                onClick={() => setSelectedPost(post)}
                                className="bg-white rounded-xl border border-gray-200 p-4 flex items-center gap-4 hover:border-emerald-300 hover:shadow-md transition-all cursor-pointer group"
                            >
                                {post.imageUrl && (
                                    <div className="w-16 h-16 rounded-lg bg-gray-50 overflow-hidden shrink-0">
                                        <img src={post.imageUrl} alt="" className="w-full h-full object-cover" />
                                    </div>
                                )}
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                                        {post.platforms.map((p) => {
                                            const badge = platformBadges[p];
                                            return badge ? (
                                                <span key={p} className={cn("text-[10px] font-medium px-1.5 py-0.5 rounded-md", badge.color)}>
                                                    {badge.label}
                                                </span>
                                            ) : null;
                                        })}
                                        <span className={cn("text-[10px] font-medium px-1.5 py-0.5 rounded-md border flex items-center gap-0.5", statusMeta.color)}>
                                            <StatusIcon className="w-3 h-3" />
                                            {statusMeta.label}
                                        </span>
                                    </div>
                                    <p className="text-sm text-gray-700 truncate">{post.caption}</p>
                                </div>
                                <p className="text-xs text-gray-400 shrink-0">
                                    {new Date(post.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                                </p>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Modals */}
            {renderCreateModal()}
            {renderDetailModal()}
        </div>
    );
}
