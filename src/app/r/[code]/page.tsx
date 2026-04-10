"use client";

import { useState } from "react";
import { Star, Send, CheckCircle2, Heart, MessageSquare } from "lucide-react";
import { cn } from "@/lib/utils";
import { useParams } from "next/navigation";

export default function QrRatingPage() {
    const params = useParams();
    const shortCode = params.code as string;

    const [rating, setRating] = useState(0);
    const [hoveredStar, setHoveredStar] = useState(0);
    const [feedback, setFeedback] = useState("");
    const [name, setName] = useState("");
    const [phone, setPhone] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [shouldRedirect, setShouldRedirect] = useState(false);

    const handleSubmit = async () => {
        if (!rating) return;
        setSubmitting(true);

        try {
            const res = await fetch(`/api/magic-qr/${shortCode}/feedback`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ rating, feedback, name, phone }),
            });

            const data = await res.json();
            if (data.success) {
                setSubmitted(true);
                setShouldRedirect(data.shouldRedirect);

                if (data.shouldRedirect && data.googleReviewUrl) {
                    setTimeout(() => {
                        window.open(data.googleReviewUrl, "_blank");
                    }, 2000);
                }
            }
        } catch {
            // Handle error silently for public page
        } finally {
            setSubmitting(false);
        }
    };

    if (submitted) {
        return (
            <div className="min-h-screen bg-gradient-to-b from-emerald-50 via-white to-white flex items-center justify-center p-6">
                <div className="w-full max-w-md text-center space-y-6">
                    <div className="w-20 h-20 rounded-full bg-emerald-100 border-2 border-emerald-200 flex items-center justify-center mx-auto animate-bounce">
                        {shouldRedirect ? (
                            <Star className="w-10 h-10 text-emerald-600" />
                        ) : (
                            <Heart className="w-10 h-10 text-emerald-600" />
                        )}
                    </div>
                    <h1 className="text-3xl font-bold text-gray-900">
                        {shouldRedirect ? "Thank You! ⭐" : "We Appreciate Your Feedback 💚"}
                    </h1>
                    <p className="text-gray-500 text-lg">
                        {shouldRedirect
                            ? "You're being redirected to leave a Google Review. Your support means the world to us!"
                            : "Thank you for sharing your thoughts. We'll use your feedback to improve our service."}
                    </p>
                    {shouldRedirect && (
                        <p className="text-sm text-gray-400 animate-pulse">Redirecting to Google Reviews...</p>
                    )}
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-b from-emerald-50 via-white to-white flex items-center justify-center p-6">
            <div className="w-full max-w-md space-y-8">
                {/* Header */}
                <div className="text-center space-y-3">
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-600 to-emerald-700 flex items-center justify-center mx-auto shadow-lg shadow-emerald-600/20">
                        <MessageSquare className="w-8 h-8 text-white" />
                    </div>
                    <h1 className="text-3xl font-bold text-gray-900">How was your experience?</h1>
                    <p className="text-gray-500">Your feedback helps us serve you better</p>
                </div>

                {/* Star Rating */}
                <div className="flex justify-center gap-3">
                    {[1, 2, 3, 4, 5].map((star) => (
                        <button
                            key={star}
                            onClick={() => setRating(star)}
                            onMouseEnter={() => setHoveredStar(star)}
                            onMouseLeave={() => setHoveredStar(0)}
                            className="transition-all duration-200 hover:scale-125 active:scale-95"
                        >
                            <Star
                                className={cn(
                                    "w-12 h-12 transition-all duration-200",
                                    (hoveredStar || rating) >= star
                                        ? "text-yellow-400 fill-yellow-400 drop-shadow-[0_0_8px_rgba(250,204,21,0.5)]"
                                        : "text-gray-300"
                                )}
                            />
                        </button>
                    ))}
                </div>

                {/* Rating Label */}
                {rating > 0 && (
                    <p className="text-center text-lg font-medium text-gray-600 animate-fade-in">
                        {rating === 1 && "😞 Sorry to hear that"}
                        {rating === 2 && "😕 We can do better"}
                        {rating === 3 && "😊 Thanks for the feedback"}
                        {rating === 4 && "😄 Glad you enjoyed it!"}
                        {rating === 5 && "🤩 You're amazing!"}
                    </p>
                )}

                {/* Feedback Form — shown for low ratings */}
                {rating > 0 && rating < 4 && (
                    <div className="space-y-4 bg-white border border-gray-200 rounded-2xl p-6 shadow-sm animate-fade-in">
                        <p className="text-sm text-gray-600 font-medium">
                            We&apos;d love to improve. Tell us what went wrong:
                        </p>
                        <textarea
                            value={feedback}
                            onChange={(e) => setFeedback(e.target.value)}
                            placeholder="What could we do better?"
                            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-900 placeholder:text-gray-400 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/50 outline-none resize-none h-24 transition-all"
                        />
                        <div className="grid grid-cols-2 gap-3">
                            <input
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="Your name (optional)"
                                className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-gray-900 placeholder:text-gray-400 focus:border-emerald-500 outline-none text-sm transition-all"
                            />
                            <input
                                type="tel"
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                                placeholder="Phone (optional)"
                                className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-gray-900 placeholder:text-gray-400 focus:border-emerald-500 outline-none text-sm transition-all"
                            />
                        </div>
                    </div>
                )}

                {/* Submit Button */}
                {rating > 0 && (
                    <button
                        onClick={handleSubmit}
                        disabled={submitting}
                        className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold py-4 rounded-2xl transition-all text-lg shadow-lg shadow-emerald-600/20 hover:shadow-emerald-600/40"
                    >
                        {submitting ? (
                            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        ) : (
                            <>
                                <Send className="w-5 h-5" />
                                {rating >= 4 ? "Submit & Leave a Google Review" : "Submit Feedback"}
                            </>
                        )}
                    </button>
                )}

                {/* Footer */}
                <p className="text-center text-xs text-gray-400">
                    Powered by <span className="text-emerald-600 font-semibold">ProRank.in</span>
                </p>
            </div>
        </div>
    );
}
