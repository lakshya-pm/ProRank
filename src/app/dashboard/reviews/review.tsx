"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";
import { formatDate } from "@/lib/utils";
import { Button, Card, inputClass, Note } from "@/components/ui";

interface Review {
    id: string;
    rating: number;
    reviewer: string;
    content: string | null;
    reply: string | null;
    draft: string | null;
    date: string;
}

export function ReviewCard({ review }: { review: Review }) {
    const router = useRouter();
    const [reply, setReply] = useState(review.draft || "");
    const [open, setOpen] = useState(!!review.draft && !review.reply);
    const [busy, setBusy] = useState<"" | "draft" | "send">("");
    const [error, setError] = useState("");

    const run = async (action: "draft" | "send") => {
        setBusy(action);
        setError("");
        const result = await api<{ reply?: string }>(`/api/reviews/${review.id}`, { body: action === "draft" ? { action } : { action, reply } });
        setBusy("");
        if (!result.success) return setError(result.error);
        if (action === "draft") {
            setReply(result.reply || "");
            setOpen(true);
        } else {
            setOpen(false);
            router.refresh();
        }
    };

    return (
        <Card>
            <p className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-bold">{review.reviewer}</span>
                <span className="text-[15px] text-quiet">{formatDate(review.date)}</span>
            </p>
            <p className="text-[#b36b00]" role="img" aria-label={`${review.rating} out of 5 stars`}>
                {"★".repeat(review.rating)}
                <span className="text-line">{"★".repeat(5 - review.rating)}</span>
            </p>
            {review.content && <p className="mt-1 whitespace-pre-line break-words">{review.content}</p>}
            {review.reply && !open && (
                <p className="mt-3 border-l-2 border-line pl-3 text-body">
                    <b className="text-ink">Your reply: </b>
                    {review.reply}
                </p>
            )}
            {open && (
                <textarea
                    rows={4}
                    aria-label={`Reply to ${review.reviewer}`}
                    maxLength={4000}
                    value={reply}
                    onChange={(e) => setReply(e.target.value)}
                    className={`${inputClass} mt-3`}
                />
            )}
            {error && (
                <Note tone="bad" className="mt-3">
                    {error}
                </Note>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
                {open ? (
                    <>
                        <Button disabled={!!busy || reply.trim().length < 2} onClick={() => run("send")}>
                            {busy === "send" ? "Sending…" : "Send to Google"}
                        </Button>
                        <Button look="quiet" disabled={!!busy} onClick={() => run("draft")}>
                            {busy === "draft" ? "Writing…" : "Write another (5 coins)"}
                        </Button>
                        <Button look="quiet" onClick={() => setOpen(false)}>
                            Close
                        </Button>
                    </>
                ) : (
                    <>
                        {!review.reply && (
                            <Button look="plain" disabled={!!busy} onClick={() => run("draft")}>
                                {busy === "draft" ? "Writing…" : "Write a reply for me (5 coins)"}
                            </Button>
                        )}
                        <Button
                            look="quiet"
                            onClick={() => {
                                if (review.reply) setReply(review.reply);
                                setOpen(true);
                            }}
                        >
                            {review.reply ? "Change reply" : "Write it myself"}
                        </Button>
                    </>
                )}
            </div>
        </Card>
    );
}
