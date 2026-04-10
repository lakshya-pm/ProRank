"use client";

import { useState, useEffect } from "react";
import {
    Star,
    MessageSquare,
    Sparkles,
    Send,
    Loader2,
    TrendingUp,
    Filter,
    ToggleLeft,
    ToggleRight,
    ThumbsUp,
    ThumbsDown,
    Inbox,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface Review {
    id: string;
    reviewer: string;
    reviewerImg?: string;
    rating: number;
    content: string;
    reviewDate: string;
    reply: string | null;
    repliedAt: string | null;
    isAutoReply: boolean;
    locationName?: string;
}

interface ReviewStats {
    totalReviews: number;
    avgRating: number;
    unreplied: number;
    autoReplied: number;
}

type RatingFilter = "ALL" | 1 | 2 | 3 | 4 | 5;

export default function ReviewsPage() {
    const [reviews, setReviews] = useState<Review[]>([]);
    const [stats, setStats] = useState<ReviewStats>({ totalReviews: 0, avgRating: 0, unreplied: 0, autoReplied: 0 });
    const [filter, setFilter] = useState<RatingFilter>("ALL");
    const [autoReplyEnabled, setAutoReplyEnabled] = useState(false);
    const [generatingReplyId, setGeneratingReplyId] = useState<string | null>(null);
    const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
    const [loading, setLoading] = useState(true);

    // Fetch reviews from API
    useEffect(() => {
        async function fetchReviews() {
            try {
                const res = await fetch("/api/reviews");
                const data = await res.json();
                if (data.success) {
                    setReviews(data.reviews || []);
                    setStats(data.stats || { totalReviews: 0, avgRating: 0, unreplied: 0, autoReplied: 0 });
                }
            } catch (err) {
                console.error("Failed to fetch reviews:", err);
            } finally {
                setLoading(false);
            }
        }
        fetchReviews();
    }, []);

    const filteredReviews =
        filter === "ALL"
            ? reviews
            : reviews.filter((r) => r.rating === filter);

    const handleGenerateReply = async (reviewId: string) => {
        setGeneratingReplyId(reviewId);
        const review = reviews.find((r) => r.id === reviewId);
        try {
            const res = await fetch("/api/reviews/generate-reply", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    reviewerName: review?.reviewer,
                    rating: review?.rating,
                    content: review?.content,
                }),
            });
            const data = await res.json();
            if (data.success) {
                setReplyDrafts((prev) => ({ ...prev, [reviewId]: data.reply }));
            }
        } catch {
            setReplyDrafts((prev) => ({
                ...prev,
                [reviewId]: `Thank you for your review, ${review?.reviewer}! We truly value your feedback.`,
            }));
        } finally {
            setGeneratingReplyId(null);
        }
    };

    const handleSendReply = async (reviewId: string) => {
        const reply = replyDrafts[reviewId];
        if (!reply) return;

        try {
            const res = await fetch("/api/reviews/auto-reply", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ reviewId, reply }),
            });
            const data = await res.json();
            if (data.success) {
                // Update the review in state
                setReviews((prev) =>
                    prev.map((r) =>
                        r.id === reviewId ? { ...r, reply, isAutoReply: true, repliedAt: new Date().toISOString() } : r
                    )
                );
                setReplyDrafts((prev) => {
                    const next = { ...prev };
                    delete next[reviewId];
                    return next;
                });
                setStats((prev) => ({
                    ...prev,
                    unreplied: Math.max(0, prev.unreplied - 1),
                    autoReplied: prev.autoReplied + 1,
                }));
            }
        } catch (err) {
            console.error("Failed to send reply:", err);
        }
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
            {/* ═══════ HEADER ═══════ */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-text-primary">Reviews</h2>
                    <p className="text-text-secondary text-sm">Manage & reply to Google reviews with AI</p>
                </div>
                <button
                    onClick={() => setAutoReplyEnabled(!autoReplyEnabled)}
                    className={cn(
                        "flex items-center gap-2 px-4 py-2.5 rounded-xl border transition-all text-sm font-medium",
                        autoReplyEnabled
                            ? "border-accent/50 bg-accent/10 text-accent-light"
                            : "border-border-default bg-surface-card text-text-muted"
                    )}
                >
                    {autoReplyEnabled ? <ToggleRight className="w-5 h-5" /> : <ToggleLeft className="w-5 h-5" />}
                    Auto-Reply {autoReplyEnabled ? "On" : "Off"}
                </button>
            </div>

            {/* ═══════ STATS ROW ═══════ */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 stagger-children">
                <div className="glass rounded-xl p-4">
                    <div className="text-2xl font-bold text-text-primary">{stats.avgRating}</div>
                    <div className="flex items-center gap-1 mt-1">
                        {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                                key={s}
                                className={cn("w-3.5 h-3.5", s <= Math.round(stats.avgRating) ? "text-warning fill-warning" : "text-text-muted")}
                            />
                        ))}
                    </div>
                    <div className="text-xs text-text-muted mt-1">Average Rating</div>
                </div>
                <div className="glass rounded-xl p-4">
                    <div className="text-2xl font-bold text-text-primary">{stats.totalReviews}</div>
                    <div className="text-xs text-text-muted mt-1">Total Reviews</div>
                </div>
                <div className="glass rounded-xl p-4">
                    <div className="text-2xl font-bold text-accent-light">{stats.totalReviews - stats.unreplied}</div>
                    <div className="text-xs text-text-muted mt-1">Replied</div>
                </div>
                <div className="glass rounded-xl p-4">
                    <div className="text-2xl font-bold text-warning-light">{stats.unreplied}</div>
                    <div className="text-xs text-text-muted mt-1">Pending Reply</div>
                </div>
            </div>

            {/* ═══════ FILTER ═══════ */}
            <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-text-muted" />
                <div className="flex items-center gap-1 glass rounded-lg p-1">
                    {(["ALL", 5, 4, 3, 2, 1] as RatingFilter[]).map((f) => (
                        <button
                            key={f}
                            onClick={() => setFilter(f)}
                            className={cn(
                                "px-3 py-1.5 rounded-md text-xs font-medium transition-all flex items-center gap-1",
                                filter === f
                                    ? "bg-brand/20 text-brand-light"
                                    : "text-text-muted hover:text-text-secondary"
                            )}
                        >
                            {f === "ALL" ? "All" : (
                                <>
                                    {f} <Star className="w-3 h-3 fill-current" />
                                </>
                            )}
                        </button>
                    ))}
                </div>
            </div>

            {/* ═══════ REVIEW LIST ═══════ */}
            {filteredReviews.length === 0 ? (
                <div className="glass rounded-xl p-12 text-center">
                    <Inbox className="w-12 h-12 text-text-muted mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-text-primary mb-2">No Reviews Yet</h3>
                    <p className="text-text-secondary text-sm max-w-md mx-auto">
                        Connect your Google Business Profile in Settings to start syncing reviews.
                        Or use Magic QR to collect feedback from your customers.
                    </p>
                </div>
            ) : (
                <div className="space-y-4 stagger-children">
                    {filteredReviews.map((review) => (
                        <div key={review.id} className="glass rounded-xl p-5 space-y-4">
                            {/* Review header */}
                            <div className="flex items-start justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-brand/20 to-accent/20 flex items-center justify-center text-text-primary font-semibold text-sm">
                                        {review.reviewer[0]}
                                    </div>
                                    <div>
                                        <h4 className="font-medium text-text-primary text-sm">{review.reviewer}</h4>
                                        <div className="flex items-center gap-2">
                                            <div className="flex">
                                                {[1, 2, 3, 4, 5].map((s) => (
                                                    <Star
                                                        key={s}
                                                        className={cn("w-3.5 h-3.5", s <= review.rating ? "text-warning fill-warning" : "text-text-muted")}
                                                    />
                                                ))}
                                            </div>
                                            <span className="text-xs text-text-muted">
                                                {new Date(review.reviewDate).toLocaleDateString("en-IN")}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-1">
                                    {review.rating >= 4 ? (
                                        <ThumbsUp className="w-4 h-4 text-accent" />
                                    ) : (
                                        <ThumbsDown className="w-4 h-4 text-danger" />
                                    )}
                                </div>
                            </div>

                            {/* Review content */}
                            <p className="text-text-secondary text-sm leading-relaxed">{review.content}</p>

                            {/* Reply section */}
                            {review.reply ? (
                                <div className="bg-surface-dark/50 rounded-lg p-3 border-l-2 border-accent/50">
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className="text-xs font-medium text-accent-light">Your Reply</span>
                                        {review.isAutoReply && (
                                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-brand/15 text-brand-light border border-brand/20">AI</span>
                                        )}
                                    </div>
                                    <p className="text-text-secondary text-sm">{review.reply}</p>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {replyDrafts[review.id] ? (
                                        <div className="space-y-2">
                                            <textarea
                                                value={replyDrafts[review.id]}
                                                onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [review.id]: e.target.value }))}
                                                className="w-full bg-surface-card border border-border-default rounded-lg px-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus:border-brand outline-none resize-none h-20 transition-all"
                                            />
                                            <div className="flex gap-2">
                                                <button
                                                    onClick={() => handleSendReply(review.id)}
                                                    className="flex items-center gap-1.5 bg-accent hover:bg-emerald-600 text-white font-medium text-xs px-4 py-2 rounded-lg transition-all"
                                                >
                                                    <Send className="w-3.5 h-3.5" />
                                                    Send Reply
                                                </button>
                                                <button
                                                    onClick={() => handleGenerateReply(review.id)}
                                                    className="flex items-center gap-1.5 glass text-text-secondary hover:text-text-primary text-xs px-3 py-2 rounded-lg transition-all"
                                                >
                                                    <Sparkles className="w-3.5 h-3.5" />
                                                    Regenerate
                                                </button>
                                            </div>
                                        </div>
                                    ) : (
                                        <button
                                            onClick={() => handleGenerateReply(review.id)}
                                            disabled={generatingReplyId === review.id}
                                            className="flex items-center gap-2 text-sm text-brand-light hover:text-brand transition-colors"
                                        >
                                            {generatingReplyId === review.id ? (
                                                <>
                                                    <Loader2 className="w-4 h-4 animate-spin" />
                                                    Generating reply...
                                                </>
                                            ) : (
                                                <>
                                                    <Sparkles className="w-4 h-4" />
                                                    Generate AI Reply
                                                </>
                                            )}
                                        </button>
                                    )}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
