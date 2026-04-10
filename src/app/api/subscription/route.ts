import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";

// GET - Fetch subscription status
export async function GET(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
        }

        const subscription = await prisma.subscription.findUnique({
            where: { userId: session.userId },
        });

        const plans = await prisma.plan.findMany({
            where: { active: true },
            orderBy: { priceYear: "asc" },
        });

        return NextResponse.json({
            success: true,
            subscription: subscription
                ? {
                    id: subscription.id,
                    planId: subscription.planId,
                    cycle: subscription.cycle,
                    status: subscription.status,
                    startDate: subscription.startDate,
                    endDate: subscription.endDate,
                    postsUsed: subscription.postsUsed,
                    citesUsed: subscription.citesUsed,
                }
                : null,
            plans: plans.map((p) => ({
                id: p.id,
                name: p.name,
                priceYear: p.priceYear,
                priceMonth: p.priceMonth,
                postLimit: p.postLimit,
                citations: p.citations,
                features: p.features,
                popular: p.popular,
            })),
        });
    } catch (error) {
        console.error("Subscription error:", error);
        return NextResponse.json({ success: false, error: "Failed to fetch subscription" }, { status: 500 });
    }
}

// POST - Create/upgrade subscription (Razorpay stub)
export async function POST(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
        }

        const { planId, cycle = "MONTHLY" } = await req.json();

        if (!planId) {
            return NextResponse.json({ success: false, error: "Plan ID is required" }, { status: 400 });
        }

        const plan = await prisma.plan.findUnique({ where: { id: planId } });
        if (!plan) {
            return NextResponse.json({ success: false, error: "Plan not found" }, { status: 404 });
        }

        // Calculate dates
        const startDate = new Date();
        const endDate = new Date();
        switch (cycle) {
            case "MONTHLY":
                endDate.setMonth(endDate.getMonth() + 1);
                break;
            case "QUARTERLY":
                endDate.setMonth(endDate.getMonth() + 3);
                break;
            case "HALF_YEARLY":
                endDate.setMonth(endDate.getMonth() + 6);
                break;
            case "YEARLY":
                endDate.setFullYear(endDate.getFullYear() + 1);
                break;
        }

        // Upsert subscription
        const subscription = await prisma.subscription.upsert({
            where: { userId: session.userId },
            update: {
                planId,
                cycle,
                startDate,
                endDate,
                status: "ACTIVE",
                postsUsed: 0,
                citesUsed: 0,
            },
            create: {
                userId: session.userId,
                planId,
                cycle,
                startDate,
                endDate,
                status: "ACTIVE",
            },
        });

        // Record transaction
        const amount = cycle === "YEARLY" ? plan.priceYear : (plan.priceMonth || Math.round(plan.priceYear / 12));
        await prisma.transaction.create({
            data: {
                userId: session.userId,
                type: "SUB_BUY",
                amount,
                description: `${plan.name} plan (${cycle})`,
                refId: subscription.id,
            },
        });

        return NextResponse.json({
            success: true,
            subscription,
            // TODO: Replace with Razorpay order when wired
            message: "Subscription created (Razorpay not yet wired)",
        });
    } catch (error) {
        console.error("Create subscription error:", error);
        return NextResponse.json({ success: false, error: "Failed to create subscription" }, { status: 500 });
    }
}
