import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";

// GET — Fetch existing roadmap
export async function GET() {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
        }

        const roadmap = await prisma.growthRoadmap.findUnique({
            where: { userId: session.userId },
        });

        if (!roadmap) {
            return NextResponse.json({ success: true, roadmap: null });
        }

        return NextResponse.json({
            success: true,
            roadmap: {
                id: roadmap.id,
                auditData: roadmap.auditData,
                weeks: roadmap.weeks,
                progress: roadmap.progress,
                generatedAt: roadmap.generatedAt,
            },
        });
    } catch (error: any) {
        console.error("[growth-roadmap] GET Error:", error?.message);
        return NextResponse.json({ success: false, error: "Failed to fetch roadmap" }, { status: 500 });
    }
}

// PATCH — Update task completion, recalculate progress
export async function PATCH(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
        }

        const { taskId, completed } = await req.json();

        const roadmap = await prisma.growthRoadmap.findUnique({
            where: { userId: session.userId },
        });

        if (!roadmap) {
            return NextResponse.json({ success: false, error: "No roadmap found" }, { status: 404 });
        }

        // Update task in weeks JSON
        const weeks = roadmap.weeks as any[];
        let totalTasks = 0;
        let completedTasks = 0;

        for (const week of weeks) {
            for (const task of week.tasks) {
                if (task.id === taskId) {
                    task.completed = completed;
                }
                totalTasks++;
                if (task.completed) completedTasks++;
            }
        }

        const progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

        await prisma.growthRoadmap.update({
            where: { userId: session.userId },
            data: { weeks, progress },
        });

        return NextResponse.json({ success: true, progress });
    } catch (error: any) {
        console.error("[growth-roadmap] PATCH Error:", error?.message);
        return NextResponse.json({ success: false, error: "Failed to update" }, { status: 500 });
    }
}
