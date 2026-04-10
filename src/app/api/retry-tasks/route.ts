import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";

/**
 * POST /api/retry-tasks
 * 
 * Bug 5 Fix: Retries failed TaskRun records with retryCount < 3.
 * Can be called:
 * - Manually by the user from the dashboard
 * - Via Vercel Cron (set up in vercel.json)
 * 
 * This endpoint finds failed tasks and re-triggers the agent executor
 * for each one individually.
 */
export async function POST(req: NextRequest) {
    try {
        // Allow both authenticated users and cron calls
        const session = await getSession();
        const cronSecret = req.headers.get("x-cron-secret");
        const isAuthedUser = !!session;
        const isCron = cronSecret === process.env.CRON_SECRET;

        if (!isAuthedUser && !isCron) {
            return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
        }

        // Find all failed tasks that can be retried
        const failedTasks = await prisma.taskRun.findMany({
            where: {
                status: "FAILED",
                retryCount: { lt: 3 },
                // Only retry tasks that failed more than 5 minutes ago (avoid tight loops)
                updatedAt: { lt: new Date(Date.now() - 5 * 60 * 1000) },
                // If called by a user, only retry their tasks
                ...(isAuthedUser && session ? { userId: session.userId } : {}),
            },
            orderBy: { updatedAt: "asc" },
            take: 10, // Process at most 10 per call to avoid timeouts
        });

        if (failedTasks.length === 0) {
            return NextResponse.json({
                success: true,
                message: "No failed tasks to retry.",
                retried: 0,
            });
        }

        const results: Array<{ taskId: string; title: string; status: string }> = [];

        for (const taskRun of failedTasks) {
            try {
                // Re-trigger the agent executor for this specific task
                const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

                // We call the agent-executor internally with the specific taskId
                // First, we need to get the user's session cookie or use internal auth
                // For cron: we make a direct internal call
                // For user: we re-use their session

                // Mark as RUNNING before retrying
                await prisma.taskRun.update({
                    where: { id: taskRun.id },
                    data: { status: "RUNNING" },
                });

                // Log the retry attempt
                await prisma.agentLog.create({
                    data: {
                        userId: taskRun.userId,
                        taskId: taskRun.taskId,
                        title: taskRun.taskTitle,
                        status: "running",
                        details: `Retry attempt ${taskRun.retryCount + 1}/3`,
                    },
                });

                // For simplicity, we call the internal agent executor endpoint
                // In production, this should be a direct function call
                const response = await fetch(`${appUrl}/api/agent-executor`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        // Forward the session cookie if available
                        ...(req.headers.get("cookie") ? { Cookie: req.headers.get("cookie")! } : {}),
                    },
                    body: JSON.stringify({
                        taskId: taskRun.taskId,
                    }),
                });

                if (response.ok) {
                    const data = await response.json();
                    const taskResult = data.results?.[0];
                    results.push({
                        taskId: taskRun.taskId,
                        title: taskRun.taskTitle,
                        status: taskResult?.status || "retried",
                    });
                } else {
                    // Mark back as FAILED if the retry call itself failed
                    await prisma.taskRun.update({
                        where: { id: taskRun.id },
                        data: {
                            status: "FAILED",
                            lastError: `Retry HTTP error: ${response.status}`,
                            retryCount: { increment: 1 },
                        },
                    });
                    results.push({
                        taskId: taskRun.taskId,
                        title: taskRun.taskTitle,
                        status: "retry_failed",
                    });
                }
            } catch (error: any) {
                console.error(`[Retry] Failed to retry task ${taskRun.taskId}:`, error?.message);
                await prisma.taskRun.update({
                    where: { id: taskRun.id },
                    data: {
                        status: "FAILED",
                        lastError: `Retry error: ${error?.message}`,
                        retryCount: { increment: 1 },
                    },
                });
                results.push({
                    taskId: taskRun.taskId,
                    title: taskRun.taskTitle,
                    status: "retry_error",
                });
            }

            // Delay between retries to avoid rate limits
            await new Promise(r => setTimeout(r, 15000));
        }

        return NextResponse.json({
            success: true,
            message: `Retried ${results.length} failed tasks.`,
            retried: results.length,
            results,
        });
    } catch (error: any) {
        console.error("[Retry Tasks] Error:", error?.message);
        return NextResponse.json(
            { success: false, error: error?.message || "Retry tasks failed" },
            { status: 500 }
        );
    }
}

// GET handler to check status of failed tasks
export async function GET(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
        }

        const taskRuns = await prisma.taskRun.findMany({
            where: { userId: session.userId },
            orderBy: { updatedAt: "desc" },
            take: 50,
        });

        const summary = {
            total: taskRuns.length,
            pending: taskRuns.filter(t => t.status === "PENDING").length,
            running: taskRuns.filter(t => t.status === "RUNNING").length,
            done: taskRuns.filter(t => t.status === "DONE").length,
            failed: taskRuns.filter(t => t.status === "FAILED").length,
            retriable: taskRuns.filter(t => t.status === "FAILED" && t.retryCount < 3).length,
        };

        return NextResponse.json({
            success: true,
            summary,
            taskRuns,
        });
    } catch (error: any) {
        return NextResponse.json(
            { success: false, error: error?.message },
            { status: 500 }
        );
    }
}
