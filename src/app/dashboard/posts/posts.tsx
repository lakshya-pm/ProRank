"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Share2, Sparkles } from "lucide-react";
import { LANGUAGES } from "@/lib/categories";
import { api } from "@/lib/client";
import { cn, formatDate } from "@/lib/utils";
import { Action } from "@/components/action";
import { PhotoInput } from "@/components/photo-input";
import { Button, Card, Empty, Field, inputClass, Note } from "@/components/ui";

interface Post {
    id: string;
    caption: string;
    hashtags: string[];
    imageUrl: string | null;
    platforms: string[];
    status: string;
    error: string | null;
    date: string;
    auto: boolean;
}
interface Props {
    shopId: string;
    posts: Post[];
    connected: string[];
    language: string;
    pageUrl: string;
    ai: boolean;
    images: boolean;
}

const NAMES: Record<string, string> = { GOOGLE: "Google", FACEBOOK: "Facebook", INSTAGRAM: "Instagram" };
const STATUS: Record<string, string> = { DRAFT: "Draft", PENDING: "Sending", SCHEDULED: "Planned", POSTED: "Posted", FAILED: "Not posted" };
const tags = (list: string[]) => list.map((t) => `#${t}`).join(" ");

export function Posts({ posts, ...props }: Props) {
    const [open, setOpen] = useState<string | null>(null);
    return (
        <div className="space-y-5">
            {open === "new" ? <Editor {...props} done={() => setOpen(null)} /> : <Button onClick={() => setOpen("new")}>Write a post</Button>}
            {posts.length === 0 && open !== "new" && <Empty title="No posts yet">Tell buyers what is new, in season or back in stock.</Empty>}
            {posts.map((post) =>
                open === post.id ? (
                    <Editor key={post.id} {...props} post={post} done={() => setOpen(null)} />
                ) : (
                    <Card key={post.id}>
                        <p className="flex flex-wrap items-baseline gap-x-3 text-[15px]">
                            <b className={cn(post.status === "FAILED" ? "text-bad" : post.status === "POSTED" ? "text-brand" : "text-warn")}>{STATUS[post.status] || post.status}</b>
                            <span className="text-quiet">
                                {formatDate(post.date)}
                                {post.auto && ", written by autopilot"}
                                {post.platforms.length > 0 && `, ${post.platforms.map((p) => NAMES[p]).join(", ")}`}
                            </span>
                        </p>
                        <div className="mt-2 flex gap-4">
                            {post.imageUrl && <Image src={post.imageUrl} alt="" width={96} height={96} unoptimized className="size-24 shrink-0 rounded object-cover" />}
                            <div className="min-w-0">
                                <p className="whitespace-pre-line break-words">{post.caption}</p>
                                {post.hashtags.length > 0 && <p className="mt-1 break-words text-brand">{tags(post.hashtags)}</p>}
                            </div>
                        </div>
                        {post.error && <p className="mt-2 text-bad">{post.error}</p>}
                        <div className="mt-4 flex flex-wrap items-start gap-2">
                            {["DRAFT", "FAILED", "SCHEDULED"].includes(post.status) && post.platforms.length > 0 && (
                                <Action path={`/api/posts/${post.id}`} busy="Posting…">
                                    Post now
                                </Action>
                            )}
                            <a
                                href={`https://wa.me/?text=${encodeURIComponent(`${post.caption}\n\n${props.pageUrl}`)}`}
                                target="_blank"
                                rel="noopener"
                                className="inline-flex min-h-11 items-center gap-2 rounded-md border border-line px-4 font-medium hover:bg-ground"
                            >
                                <Share2 className="size-5" aria-hidden /> Share on WhatsApp
                            </a>
                            {post.status !== "POSTED" && post.status !== "PENDING" && (
                                <Button look="quiet" onClick={() => setOpen(post.id)}>
                                    Edit
                                </Button>
                            )}
                            <Action path={`/api/posts/${post.id}`} method="DELETE" look="quiet" confirm={post.status === "POSTED" ? "Remove from this list? It stays on your accounts." : "Delete this post?"}>
                                Delete
                            </Action>
                        </div>
                    </Card>
                ),
            )}
        </div>
    );
}

function Editor({ shopId, connected, language, ai, images, post, done }: Omit<Props, "posts" | "pageUrl"> & { post?: Post; done: () => void }) {
    const router = useRouter();
    const [topic, setTopic] = useState("");
    const [lang, setLang] = useState(language);
    const [caption, setCaption] = useState(post?.caption || "");
    const [hashtags, setHashtags] = useState(tags(post?.hashtags || []));
    const [imageUrl, setImageUrl] = useState(post?.imageUrl || null);
    const [platforms, setPlatforms] = useState(post?.platforms || connected.filter((p) => p !== "INSTAGRAM"));
    const [when, setWhen] = useState("");
    const [busy, setBusy] = useState<"" | "text" | "image" | "save">("");
    const [error, setError] = useState("");

    const ask = async <T,>(kind: "text" | "image" | "save", path: string, options: Parameters<typeof api>[1], onDone: (result: T) => void) => {
        setBusy(kind);
        setError("");
        const result = await api<T>(path, options);
        setBusy("");
        if (result.success) onDone(result);
        else setError(result.error);
    };

    return (
        <Card>
            <form
                className="space-y-4"
                onSubmit={(e) => {
                    e.preventDefault();
                    const body = {
                        caption,
                        hashtags: hashtags.split(/[\s,#]+/).filter(Boolean),
                        imageUrl,
                        platforms,
                        // The browser's own time zone is used, so "6 pm" means 6 pm for the shopkeeper.
                        ...(when ? { scheduledFor: new Date(when).toISOString() } : {}),
                    };
                    ask("save", post ? `/api/posts/${post.id}` : `/api/shops/${shopId}/posts`, { method: post ? "PATCH" : "POST", body }, () => {
                        done();
                        router.refresh();
                    });
                }}
            >
                {!post && (
                    <div className="rounded-md bg-ground p-4">
                        <Field label="What is it about?" hint={ai ? "Give the real price or offer if you want it in the post. The AI does not make them up." : "AI writing is not set up yet, so write the post yourself below."}>
                            <input value={topic} onChange={(e) => setTopic(e.target.value)} maxLength={300} placeholder="Fresh Kashmiri almonds have arrived" className={inputClass} />
                        </Field>
                        <div className="mt-3 flex flex-wrap gap-2">
                            <select aria-label="Language" value={lang} onChange={(e) => setLang(e.target.value)} className={cn(inputClass, "w-auto")}>
                                {LANGUAGES.map((l) => (
                                    <option key={l}>{l}</option>
                                ))}
                            </select>
                            <Button
                                look="plain"
                                disabled={!ai || !!busy || topic.trim().length < 3}
                                onClick={() =>
                                    ask<{ caption: string; hashtags: string[] }>("text", `/api/shops/${shopId}/write`, { body: { what: "caption", topic, language: lang } }, (r) => {
                                        setCaption(r.caption);
                                        setHashtags(tags(r.hashtags));
                                    })
                                }
                            >
                                <Sparkles className="size-5" aria-hidden /> {busy === "text" ? "Writing…" : "Write it (10 coins)"}
                            </Button>
                            {images && (
                                <Button
                                    look="plain"
                                    disabled={!!busy || topic.trim().length < 3}
                                    onClick={() => ask<{ url: string }>("image", `/api/shops/${shopId}/write`, { body: { what: "image", topic } }, (r) => setImageUrl(r.url))}
                                >
                                    {busy === "image" ? "Drawing…" : "Make a picture (50 coins)"}
                                </Button>
                            )}
                        </div>
                    </div>
                )}
                <Field label="Post">
                    <textarea required rows={6} maxLength={1500} value={caption} onChange={(e) => setCaption(e.target.value)} className={inputClass} />
                </Field>
                <Field label="Hashtags (optional)">
                    <input value={hashtags} onChange={(e) => setHashtags(e.target.value)} className={inputClass} />
                </Field>
                <PhotoInput value={imageUrl} onChange={setImageUrl} />
                {connected.length > 0 ? (
                    <fieldset>
                        <legend className="mb-1 font-medium">Post to</legend>
                        <div className="flex flex-wrap gap-x-6 gap-y-2">
                            {connected.map((p) => (
                                <label key={p} className="flex items-center gap-2">
                                    <input
                                        type="checkbox"
                                        checked={platforms.includes(p)}
                                        onChange={(e) => setPlatforms(e.target.checked ? [...platforms, p] : platforms.filter((x) => x !== p))}
                                        className="size-5 accent-brand"
                                    />
                                    {NAMES[p]}
                                    {p === "INSTAGRAM" && !imageUrl && <span className="text-quiet">(needs a photo)</span>}
                                </label>
                            ))}
                        </div>
                        <Field label="Post it later (optional)" hint="Planned posts go out once a day, in the morning after this time." className="mt-3 max-w-xs">
                            <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} className={inputClass} />
                        </Field>
                    </fieldset>
                ) : (
                    <p className="text-body">
                        <Link href="/dashboard/google" className="text-brand underline">
                            Connect Google, Facebook or Instagram
                        </Link>{" "}
                        to publish from here. You can share on WhatsApp without that.
                    </p>
                )}
                {error && <Note tone="bad">{error}</Note>}
                <div className="flex gap-3">
                    <Button type="submit" disabled={!!busy}>
                        {busy === "save" ? "Saving…" : when ? "Plan it" : "Save draft"}
                    </Button>
                    <Button look="plain" onClick={done}>
                        Cancel
                    </Button>
                </div>
            </form>
        </Card>
    );
}
