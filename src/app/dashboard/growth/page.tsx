"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
    Send,
    Sparkles,
    Loader2,
    CheckCircle2,
    Circle,
    ArrowRight,
    RefreshCw,
    Target,
    TrendingUp,
    MessageCircle,
    BarChart3,
    Zap,
    Play,
    Bot,
    AlertCircle,
    Clock,
    ExternalLink,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface ChatMsg {
    id: string;
    role: "user" | "assistant";
    content: string;
    metadata?: { buttons?: { label: string; href: string }[] };
    createdAt: string;
}

interface RoadmapTask {
    id: string;
    title: string;
    why: string;
    action: string;
    category: string;
    priority: string;
    mode?: "auto" | "manual";
    completed: boolean;
}

interface RoadmapWeek {
    week: number;
    title: string;
    tasks: RoadmapTask[];
}

interface Roadmap {
    auditData: any;
    weeks: RoadmapWeek[];
    progress: number;
    generatedAt: string;
}

type Tab = "chat" | "roadmap";

interface AgentLogEntry {
    taskId: string;
    title: string;
    status: "running" | "completed" | "failed";
    details: string;
    timestamp: string;
}

export default function GrowthPage() {
    const [tab, setTab] = useState<Tab>("chat");
    const [messages, setMessages] = useState<ChatMsg[]>([]);
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(false);
    const [chatLoading, setChatLoading] = useState(true);
    const [roadmap, setRoadmap] = useState<Roadmap | null>(null);
    const [roadmapLoading, setRoadmapLoading] = useState(false);
    const [genLoading, setGenLoading] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    // Agent state
    const [agentRunning, setAgentRunning] = useState(false);
    const [runningTaskId, setRunningTaskId] = useState<string | null>(null);
    const [executionLog, setExecutionLog] = useState<AgentLogEntry[]>([]);
    const logEndRef = useRef<HTMLDivElement>(null);

    // Scroll to bottom on new message
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    // Load chat history + roadmap + agent logs on mount
    useEffect(() => {
        loadChat();
        loadRoadmap();
        loadAgentLogs();
    }, []);

    const loadAgentLogs = async () => {
        try {
            const res = await fetch("/api/agent-executor");
            const data = await res.json();
            if (data.success && data.logs?.length > 0) {
                setExecutionLog(
                    data.logs
                        .filter((l: any) => l.status !== "running")
                        .reverse()
                        .map((l: any) => ({
                            taskId: l.taskId,
                            title: l.title,
                            status: l.status as "completed" | "failed",
                            details: l.details,
                            timestamp: l.createdAt,
                        }))
                );
            }
        } catch { }
    };

    const loadChat = async () => {
        setChatLoading(true);
        try {
            const res = await fetch("/api/growth-chat");
            const data = await res.json();
            if (data.success && data.messages?.length > 0) {
                setMessages(data.messages);
            }
        } catch { }
        setChatLoading(false);
    };

    const loadRoadmap = async () => {
        setRoadmapLoading(true);
        try {
            const res = await fetch("/api/growth-roadmap");
            const data = await res.json();
            if (data.success && data.roadmap) {
                setRoadmap(data.roadmap);
            }
        } catch { }
        setRoadmapLoading(false);
    };

    const sendMessage = async () => {
        if (!input.trim() || loading) return;
        const userMsg: ChatMsg = {
            id: `temp-${Date.now()}`,
            role: "user",
            content: input.trim(),
            createdAt: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, userMsg]);
        setInput("");
        setLoading(true);
        try {
            const res = await fetch("/api/growth-chat", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ message: userMsg.content }),
            });
            const data = await res.json();
            if (data.success) {
                setMessages((prev) => [...prev, data.message]);
            }
        } catch { }
        setLoading(false);
    };

    const generateRoadmap = async () => {
        setGenLoading(true);
        try {
            const res = await fetch("/api/growth-roadmap/generate", { method: "POST" });
            const data = await res.json();
            if (data.success) {
                setRoadmap({
                    auditData: data.auditData,
                    weeks: data.weeks,
                    progress: 0,
                    generatedAt: new Date().toISOString(),
                });
                setTab("roadmap");
            }
        } catch { }
        setGenLoading(false);
    };

    const toggleTask = async (taskId: string, completed: boolean) => {
        // Optimistic update
        setRoadmap((prev) => {
            if (!prev) return prev;
            const updated = {
                ...prev,
                weeks: prev.weeks.map((w) => ({
                    ...w,
                    tasks: w.tasks.map((t) =>
                        t.id === taskId ? { ...t, completed } : t
                    ),
                })),
            };
            // Recalculate progress
            const total = updated.weeks.reduce((a, w) => a + w.tasks.length, 0);
            const done = updated.weeks.reduce(
                (a, w) => a + w.tasks.filter((t) => t.completed).length,
                0
            );
            updated.progress = total > 0 ? Math.round((done / total) * 100) : 0;
            return updated;
        });

        // Persist to server
        await fetch("/api/growth-roadmap", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ taskId, completed }),
        });
    };

    // ═══════ AGENT EXECUTION ═══════
    const executeAllTasks = async () => {
        if (agentRunning) return;
        setAgentRunning(true);
        // Don't clear logs — append to history

        try {
            // Get all incomplete tasks
            const incompleteTasks = roadmap?.weeks.flatMap((w) => w.tasks.filter((t) => !t.completed)) || [];

            for (const task of incompleteTasks) {
                setRunningTaskId(task.id);
                setExecutionLog((prev) => [
                    ...prev,
                    { taskId: task.id, title: task.title, status: "running", details: "Starting...", timestamp: new Date().toISOString() },
                ]);

                try {
                    const res = await fetch("/api/agent-executor", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ taskId: task.id }),
                    });
                    const data = await res.json();

                    if (data.success) {
                        // Update roadmap local state
                        setRoadmap((prev) => {
                            if (!prev) return prev;
                            const updated = {
                                ...prev,
                                weeks: prev.weeks.map((w) => ({
                                    ...w,
                                    tasks: w.tasks.map((t) => t.id === task.id ? { ...t, completed: true } : t),
                                })),
                                progress: data.progress ?? prev.progress,
                            };
                            return updated;
                        });

                        setExecutionLog((prev) =>
                            prev.map((e) =>
                                e.taskId === task.id
                                    ? { ...e, status: "completed", details: data.results?.[0]?.details || "Done" }
                                    : e
                            )
                        );
                    } else {
                        setExecutionLog((prev) =>
                            prev.map((e) =>
                                e.taskId === task.id
                                    ? { ...e, status: "failed", details: data.error || "Failed" }
                                    : e
                            )
                        );
                    }
                } catch (err: any) {
                    setExecutionLog((prev) =>
                        prev.map((e) =>
                            e.taskId === task.id
                                ? { ...e, status: "failed", details: err?.message || "Network error" }
                                : e
                        )
                    );
                }

                // Small delay between tasks
                await new Promise((r) => setTimeout(r, 500));
            }
        } catch { } finally {
            setRunningTaskId(null);
            setAgentRunning(false);
            loadRoadmap(); // Refresh from server
        }
    };

    const executeSingleTask = async (taskId: string) => {
        if (agentRunning) return;
        setAgentRunning(true);
        setRunningTaskId(taskId);

        const task = roadmap?.weeks.flatMap((w) => w.tasks).find((t) => t.id === taskId);
        setExecutionLog((prev) => [
            ...prev,
            { taskId, title: task?.title || taskId, status: "running", details: "Executing...", timestamp: new Date().toISOString() },
        ]);

        try {
            const res = await fetch("/api/agent-executor", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ taskId }),
            });
            const data = await res.json();

            if (data.success) {
                setRoadmap((prev) => {
                    if (!prev) return prev;
                    return {
                        ...prev,
                        weeks: prev.weeks.map((w) => ({
                            ...w,
                            tasks: w.tasks.map((t) => t.id === taskId ? { ...t, completed: true } : t),
                        })),
                        progress: data.progress ?? prev.progress,
                    };
                });

                setExecutionLog((prev) =>
                    prev.map((e) =>
                        e.taskId === taskId
                            ? { ...e, status: "completed", details: data.results?.[0]?.details || "Done" }
                            : e
                    )
                );
            } else {
                setExecutionLog((prev) =>
                    prev.map((e) =>
                        e.taskId === taskId
                            ? { ...e, status: "failed", details: data.error || "Failed" }
                            : e
                    )
                );
            }
        } catch (err: any) {
            setExecutionLog((prev) =>
                prev.map((e) =>
                    e.taskId === taskId
                        ? { ...e, status: "failed", details: err?.message || "Network error" }
                        : e
                )
            );
        } finally {
            setRunningTaskId(null);
            setAgentRunning(false);
            loadRoadmap();
        }
    };

    // Auto-scroll log
    useEffect(() => {
        logEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [executionLog]);

    const suggestedPrompts = [
        "What should I do first to grow my business?",
        "How can I get more 5-star reviews?",
        "What should I post on social media this week?",
        "How do I beat my competitors on Google Maps?",
    ];

    const priorityColors: Record<string, string> = {
        high: "text-red-500 bg-red-500/10 border-red-500/20",
        medium: "text-amber-500 bg-amber-500/10 border-amber-500/20",
        low: "text-blue-400 bg-blue-400/10 border-blue-400/20",
    };

    const categoryIcons: Record<string, typeof Target> = {
        reviews: MessageCircle,
        posts: Sparkles,
        setup: Zap,
        qr: Target,
        audit: BarChart3,
        competitors: TrendingUp,
        keywords: Target,
    };

    return (
        <div className="h-[calc(100vh-7rem)] flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-500/20">
                        <Sparkles className="w-5 h-5 text-white" />
                    </div>
                    <div>
                        <h1 className="text-lg font-bold text-text-primary">AI Growth Engine</h1>
                        <p className="text-xs text-text-muted">Your AI business consultant</p>
                    </div>
                </div>

                {/* Tab switcher */}
                <div className="flex gap-1 bg-surface-elevated rounded-xl p-1">
                    <button
                        onClick={() => setTab("chat")}
                        className={cn(
                            "flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-all",
                            tab === "chat"
                                ? "bg-brand text-white shadow-sm"
                                : "text-text-muted hover:text-text-primary"
                        )}
                    >
                        <MessageCircle className="w-4 h-4" />
                        Chat
                    </button>
                    <button
                        onClick={() => setTab("roadmap")}
                        className={cn(
                            "flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-all",
                            tab === "roadmap"
                                ? "bg-brand text-white shadow-sm"
                                : "text-text-muted hover:text-text-primary"
                        )}
                    >
                        <Target className="w-4 h-4" />
                        Roadmap
                        {roadmap && (
                            <span className="ml-1 px-1.5 py-0.5 rounded-full bg-white/20 text-[10px] font-bold">
                                {roadmap.progress}%
                            </span>
                        )}
                    </button>
                </div>
            </div>

            {/* ═══════ CHAT TAB ═══════ */}
            {tab === "chat" && (
                <div className="flex-1 flex flex-col glass rounded-2xl border border-border-subtle overflow-hidden">
                    {/* Messages */}
                    <div className="flex-1 overflow-y-auto p-4 space-y-4">
                        {chatLoading ? (
                            <div className="flex items-center justify-center h-full">
                                <Loader2 className="w-6 h-6 animate-spin text-brand" />
                            </div>
                        ) : messages.length === 0 ? (
                            // Welcome state
                            <div className="flex flex-col items-center justify-center h-full text-center px-4">
                                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center mb-4 shadow-lg shadow-emerald-500/20">
                                    <Sparkles className="w-8 h-8 text-white" />
                                </div>
                                <h2 className="text-xl font-bold text-text-primary mb-2">
                                    How can I help you grow today?
                                </h2>
                                <p className="text-text-secondary text-sm mb-6 max-w-md">
                                    I&apos;m your AI business consultant. Ask me anything about growing your business,
                                    managing reviews, or creating content.
                                </p>

                                {/* Generate roadmap CTA */}
                                {!roadmap && (
                                    <button
                                        onClick={generateRoadmap}
                                        disabled={genLoading}
                                        className="flex items-center gap-2 px-5 py-3 bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-semibold rounded-xl hover:shadow-lg transition-all mb-6 disabled:opacity-50"
                                    >
                                        {genLoading ? (
                                            <><Loader2 className="w-5 h-5 animate-spin" /> Analyzing your business...</>
                                        ) : (
                                            <><Target className="w-5 h-5" /> Generate My Growth Roadmap</>
                                        )}
                                    </button>
                                )}

                                {/* Suggested prompts */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 w-full max-w-lg">
                                    {suggestedPrompts.map((prompt) => (
                                        <button
                                            key={prompt}
                                            onClick={() => {
                                                setInput(prompt);
                                                setTimeout(() => {
                                                    const btn = document.getElementById("send-btn");
                                                    btn?.click();
                                                }, 100);
                                            }}
                                            className="text-left px-4 py-3 rounded-xl border border-border-default bg-surface-elevated hover:bg-surface-dark hover:border-brand/30 transition-all text-sm text-text-secondary"
                                        >
                                            {prompt}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            // Chat messages
                            <>
                                {messages.map((msg) => (
                                    <div
                                        key={msg.id}
                                        className={cn(
                                            "flex gap-3",
                                            msg.role === "user" ? "justify-end" : "justify-start"
                                        )}
                                    >
                                        {msg.role === "assistant" && (
                                            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shrink-0 mt-1">
                                                <Sparkles className="w-4 h-4 text-white" />
                                            </div>
                                        )}
                                        <div
                                            className={cn(
                                                "max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed",
                                                msg.role === "user"
                                                    ? "bg-brand text-white rounded-br-md"
                                                    : "bg-surface-elevated text-text-primary border border-border-subtle rounded-bl-md"
                                            )}
                                        >
                                            {/* Render markdown-ish content */}
                                            {msg.content.split("\n").map((line, i) => {
                                                // Render links as clickable buttons
                                                const linkMatch = line.match(/\[(.+?)\]\((.+?)\)/);
                                                if (linkMatch) {
                                                    const [, text, href] = linkMatch;
                                                    const before = line.slice(0, line.indexOf("["));
                                                    const after = line.slice(line.indexOf(")") + 1);
                                                    return (
                                                        <p key={i}>
                                                            {before}
                                                            <Link href={href} className="text-brand underline font-medium hover:text-brand-light">
                                                                {text}
                                                            </Link>
                                                            {after}
                                                        </p>
                                                    );
                                                }
                                                if (line.startsWith("**") && line.endsWith("**")) {
                                                    return <p key={i} className="font-semibold">{line.replace(/\*\*/g, "")}</p>;
                                                }
                                                if (line.trim() === "") return <br key={i} />;
                                                return <p key={i}>{line}</p>;
                                            })}

                                            {/* Action buttons */}
                                            {msg.metadata?.buttons && msg.metadata.buttons.length > 0 && (
                                                <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t border-border-subtle">
                                                    {msg.metadata.buttons.map((btn, i) => (
                                                        <Link
                                                            key={i}
                                                            href={btn.href}
                                                            className="flex items-center gap-1.5 px-3 py-1.5 bg-brand/10 text-brand text-xs font-semibold rounded-lg hover:bg-brand/20 transition-colors"
                                                        >
                                                            {btn.label}
                                                            <ArrowRight className="w-3 h-3" />
                                                        </Link>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ))}
                                {loading && (
                                    <div className="flex gap-3">
                                        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shrink-0">
                                            <Sparkles className="w-4 h-4 text-white" />
                                        </div>
                                        <div className="bg-surface-elevated rounded-2xl rounded-bl-md px-4 py-3 border border-border-subtle">
                                            <div className="flex gap-1">
                                                <div className="w-2 h-2 bg-text-muted rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                                                <div className="w-2 h-2 bg-text-muted rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                                                <div className="w-2 h-2 bg-text-muted rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                                            </div>
                                        </div>
                                    </div>
                                )}
                                <div ref={messagesEndRef} />
                            </>
                        )}
                    </div>

                    {/* Input bar */}
                    <div className="border-t border-border-subtle p-4">
                        <div className="flex gap-2">
                            <input
                                type="text"
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && sendMessage()}
                                placeholder="Ask me anything about growing your business..."
                                className="flex-1 bg-surface-elevated border border-border-default rounded-xl px-4 py-3 text-text-primary placeholder:text-text-muted focus:border-brand focus:ring-1 focus:ring-brand/30 outline-none transition-all text-sm"
                                disabled={loading}
                            />
                            <button
                                id="send-btn"
                                onClick={sendMessage}
                                disabled={loading || !input.trim()}
                                className="px-4 py-3 bg-brand hover:bg-brand-deep disabled:opacity-50 text-white rounded-xl transition-all"
                            >
                                {loading ? (
                                    <Loader2 className="w-5 h-5 animate-spin" />
                                ) : (
                                    <Send className="w-5 h-5" />
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ═══════ ROADMAP TAB ═══════ */}
            {tab === "roadmap" && (
                <div className="flex-1 overflow-y-auto overflow-x-hidden space-y-4">
                    {roadmapLoading ? (
                        <div className="flex items-center justify-center h-64">
                            <Loader2 className="w-6 h-6 animate-spin text-brand" />
                        </div>
                    ) : !roadmap ? (
                        <div className="flex flex-col items-center justify-center h-64 text-center">
                            <Target className="w-12 h-12 text-text-muted mb-4" />
                            <h2 className="text-lg font-bold text-text-primary mb-2">No Roadmap Yet</h2>
                            <p className="text-text-secondary text-sm mb-4">
                                Generate a personalized growth plan based on your business data.
                            </p>
                            <button
                                onClick={generateRoadmap}
                                disabled={genLoading}
                                className="flex items-center gap-2 px-5 py-3 bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-semibold rounded-xl hover:shadow-lg transition-all disabled:opacity-50"
                            >
                                {genLoading ? (
                                    <><Loader2 className="w-5 h-5 animate-spin" /> Analyzing...</>
                                ) : (
                                    <><Sparkles className="w-5 h-5" /> Generate My Roadmap</>
                                )}
                            </button>
                        </div>
                    ) : (
                        <>
                            {/* Progress header + Agent controls */}
                            <div className="glass rounded-2xl border border-border-subtle p-5">
                                <div className="flex items-center justify-between mb-3">
                                    <div>
                                        <h2 className="text-lg font-bold text-text-primary flex items-center gap-2">
                                            <Bot className="w-5 h-5 text-emerald-500" />
                                            Your Growth Roadmap
                                        </h2>
                                        <p className="text-xs text-text-muted">
                                            Generated {new Date(roadmap.generatedAt).toLocaleDateString()}
                                            {roadmap.progress === 100 && " · ✨ Phase 2 will auto-generate!"}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <button
                                            onClick={generateRoadmap}
                                            disabled={genLoading}
                                            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-text-muted hover:text-text-primary bg-surface-elevated rounded-lg border border-border-default transition-colors disabled:opacity-50"
                                        >
                                            <RefreshCw className={cn("w-3.5 h-3.5", genLoading && "animate-spin")} />
                                            Regenerate
                                        </button>
                                        <button
                                            onClick={executeAllTasks}
                                            disabled={agentRunning || roadmap.progress === 100}
                                            className={cn(
                                                "flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-xl transition-all",
                                                agentRunning
                                                    ? "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                                                    : "bg-gradient-to-r from-emerald-500 to-teal-600 text-white hover:shadow-lg hover:shadow-emerald-500/20 hover:-translate-y-0.5",
                                                roadmap.progress === 100 && "opacity-50 cursor-not-allowed"
                                            )}
                                        >
                                            {agentRunning ? (
                                                <><Loader2 className="w-4 h-4 animate-spin" /> Agent Working...</>
                                            ) : roadmap.progress === 100 ? (
                                                <><CheckCircle2 className="w-4 h-4" /> All Done!</>
                                            ) : (
                                                <><Play className="w-4 h-4" /> Execute All Tasks</>
                                            )}
                                        </button>
                                        <span className="text-2xl font-bold text-brand">{roadmap.progress}%</span>
                                    </div>
                                </div>
                                {/* Progress bar */}
                                <div className="h-3 bg-surface-elevated rounded-full overflow-hidden">
                                    <div
                                        className={cn(
                                            "h-full rounded-full transition-all duration-500",
                                            agentRunning
                                                ? "bg-gradient-to-r from-amber-500 to-orange-500 animate-pulse"
                                                : "bg-gradient-to-r from-emerald-500 to-teal-500"
                                        )}
                                        style={{ width: `${roadmap.progress}%` }}
                                    />
                                </div>
                            </div>

                            {/* ═══════ EXECUTION LOG ═══════ */}
                            {executionLog.length > 0 && (
                                <div className="glass rounded-2xl border border-border-subtle overflow-hidden">
                                    <div className="px-5 py-3 border-b border-border-subtle flex items-center gap-2">
                                        <Bot className="w-4 h-4 text-emerald-500" />
                                        <h3 className="font-semibold text-text-primary text-sm">Agent Execution Log</h3>
                                        {agentRunning && <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-500 ml-auto" />}
                                    </div>
                                    <div className="max-h-64 overflow-y-auto divide-y divide-border-subtle">
                                        {executionLog.map((entry, i) => (
                                            <div key={`${entry.taskId}-${i}`} className="px-5 py-2.5 flex items-start gap-3">
                                                {entry.status === "running" ? (
                                                    <Loader2 className="w-4 h-4 animate-spin text-amber-500 mt-0.5 shrink-0" />
                                                ) : entry.status === "completed" ? (
                                                    <CheckCircle2 className="w-4 h-4 text-green-500 mt-0.5 shrink-0" />
                                                ) : (
                                                    <AlertCircle className="w-4 h-4 text-red-500 mt-0.5 shrink-0" />
                                                )}
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-sm font-medium text-text-primary break-words">{entry.title}</p>
                                                    <p className="text-xs text-text-muted break-words whitespace-pre-wrap">{entry.details}</p>
                                                </div>
                                                <span className="text-[10px] text-text-muted shrink-0 whitespace-nowrap">
                                                    {new Date(entry.timestamp).toLocaleTimeString()}
                                                </span>
                                            </div>
                                        ))}
                                        <div ref={logEndRef} />
                                    </div>
                                </div>
                            )}

                            {/* Week cards */}
                            {roadmap.weeks.map((week) => {
                                const weekDone = week.tasks.filter((t) => t.completed).length;
                                const weekTotal = week.tasks.length;
                                return (
                                    <div key={week.week} className="glass rounded-2xl border border-border-subtle overflow-hidden">
                                        <div className="px-5 py-4 border-b border-border-subtle flex items-center justify-between">
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 rounded-lg bg-brand/10 flex items-center justify-center">
                                                    <span className="text-sm font-bold text-brand">{week.week}</span>
                                                </div>
                                                <div>
                                                    <h3 className="font-semibold text-text-primary">{week.title}</h3>
                                                    <p className="text-[11px] text-text-muted">{weekDone}/{weekTotal} completed</p>
                                                </div>
                                            </div>
                                            {weekDone === weekTotal && weekTotal > 0 && (
                                                <CheckCircle2 className="w-5 h-5 text-green-500" />
                                            )}
                                        </div>
                                        <div className="divide-y divide-border-subtle">
                                            {week.tasks.map((task) => {
                                                const Icon = categoryIcons[task.category] || Target;
                                                const isRunning = runningTaskId === task.id;
                                                const titleLower = task.title.toLowerCase();
                                                const isManual = task.mode === "manual" 
                                                    || task.category === "manual"
                                                    || titleLower.includes("upload")
                                                    || titleLower.includes("add your")
                                                    || titleLower.includes("ask customers")
                                                    || titleLower.includes("share your")
                                                    || titleLower.includes("place your")
                                                    || titleLower.includes("actively ask")
                                                    || titleLower.includes("establish a consistent");
                                                return (
                                                    <div
                                                        key={task.id}
                                                        className={cn(
                                                            "flex items-start gap-3 px-5 py-3.5 group transition-all",
                                                            task.completed && "opacity-60",
                                                            isRunning && "bg-amber-500/5 border-l-2 border-l-amber-500"
                                                        )}
                                                    >
                                                        <div className="mt-0.5 shrink-0">
                                                            {isRunning ? (
                                                                <Loader2 className="w-5 h-5 animate-spin text-amber-500" />
                                                            ) : task.completed ? (
                                                                <CheckCircle2 className="w-5 h-5 text-green-500" />
                                                            ) : (
                                                                <button onClick={() => toggleTask(task.id, !task.completed)}>
                                                                    <Circle className="w-5 h-5 text-text-muted hover:text-brand transition-colors" />
                                                                </button>
                                                            )}
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <div className="flex items-center gap-2 mb-0.5">
                                                                <span className={cn(
                                                                    "text-sm font-medium",
                                                                    task.completed ? "line-through text-text-muted" : "text-text-primary",
                                                                    isRunning && "text-amber-400"
                                                                )}>
                                                                    {task.title}
                                                                </span>
                                                                <span className={cn(
                                                                    "text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded border",
                                                                    priorityColors[task.priority] || priorityColors.medium
                                                                )}>
                                                                    {task.priority}
                                                                </span>
                                                                <span className={cn(
                                                                    "text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded",
                                                                    isManual
                                                                        ? "bg-orange-500/10 text-orange-400 border border-orange-500/20"
                                                                        : "bg-cyan-500/10 text-cyan-400 border border-cyan-500/20"
                                                                )}>
                                                                    {isManual ? "📋 Manual" : "🤖 Auto"}
                                                                </span>
                                                            </div>
                                                            <p className="text-xs text-text-muted break-words">{task.why}</p>
                                                            {isRunning && (
                                                                <p className="text-xs text-amber-400 mt-1 flex items-center gap-1">
                                                                    <Clock className="w-3 h-3" /> Agent is working on this...
                                                                </p>
                                                            )}
                                                        </div>
                                                        {!task.completed && !isRunning && (
                                                            isManual ? (
                                                                <a
                                                                    href={task.action}
                                                                    target={task.action.startsWith("http") ? "_blank" : undefined}
                                                                    rel="noopener noreferrer"
                                                                    className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-orange-400 bg-orange-500/10 rounded-lg hover:bg-orange-500/20 transition-all opacity-0 group-hover:opacity-100"
                                                                >
                                                                    <ExternalLink className="w-3 h-3" /> Go Do This
                                                                </a>
                                                            ) : (
                                                                <button
                                                                    onClick={() => executeSingleTask(task.id)}
                                                                    disabled={agentRunning}
                                                                    className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-400 bg-emerald-500/10 rounded-lg hover:bg-emerald-500/20 transition-all opacity-0 group-hover:opacity-100 disabled:opacity-30"
                                                                >
                                                                    <Play className="w-3 h-3" /> Execute
                                                                </button>
                                                            )
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                );
                            })}
                        </>
                    )}
                </div>
            )}
        </div>
    );
}
