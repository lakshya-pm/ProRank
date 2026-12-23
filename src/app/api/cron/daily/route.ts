import prisma from "@/lib/prisma";
import { ApiError, route } from "@/lib/http";
import { sendWeeklyReport } from "@/lib/email";
import { runAutopilot } from "@/lib/growth";
import { PLANS } from "@/lib/plans";
import { publishPost } from "@/lib/publish";
import { eventTotals } from "@/lib/shops";
import { daysAgo, indiaDay } from "@/lib/utils";

export const maxDuration = 300;
const BUDGET_MS = 240_000;

/** Runs every day: posts that are due, autopilot for paying shops, the Monday report, and cleaning up. */
export const GET = route({ access: "cron" }, async () => {
    const started = Date.now();
    const timeLeft = () => Date.now() - started < BUDGET_MS;
    const now = new Date();

    // A post left half-sent by a crash is shown as failed, so the owner can check and try again.
    await prisma.post.updateMany({
        where: { status: "PENDING", updatedAt: { lt: new Date(now.getTime() - 15 * 60_000) } },
        data: { status: "FAILED", error: "We were interrupted while posting. Check your page before trying again." },
    });

    let published = 0;
    const due = await prisma.post.findMany({ where: { status: "SCHEDULED", scheduledFor: { lte: now } }, orderBy: { scheduledFor: "asc" }, take: 100 });
    for (const post of due) {
        if (!timeLeft()) break;
        try {
            if ((await publishPost(post.id)).posted.length > 0) published++;
        } catch (error) {
            console.error("[cron] post", post.id, error);
        }
    }

    // Shops that have waited longest go first, so a full day is picked up the next day.
    let autopilot = 0;
    const paid = Object.entries(PLANS).filter(([, p]) => p.autopilot).map(([id]) => id);
    const shops = await prisma.shop.findMany({
        where: {
            autopilot: true,
            status: "LIVE",
            isExample: false,
            owner: { isActive: true, subscription: { status: "ACTIVE", endDate: { gt: now }, planId: { in: paid } } },
        },
        orderBy: { lastAutopilotAt: { sort: "asc", nulls: "first" } },
        select: { id: true },
        take: 200,
    });
    for (const shop of shops) {
        if (!timeLeft()) break;
        try {
            await runAutopilot(shop.id);
            autopilot++;
        } catch (error) {
            if (!(error instanceof ApiError)) console.error("[cron] autopilot", shop.id, error);
        }
    }

    let reports = 0;
    if (indiaDay(now).getUTCDay() === 1) {
        const readers = await prisma.shop.findMany({
            where: { status: "LIVE", isExample: false, owner: { emailVerified: true, isActive: true } },
            include: { owner: { select: { email: true } } },
        });
        for (const shop of readers) {
            if (!timeLeft()) break;
            const { current: c } = await eventTotals(shop.id, 7);
            const [messages, drafts] = await Promise.all([
                prisma.shopMessage.count({ where: { shopId: shop.id, readAt: null } }),
                prisma.post.count({ where: { shopId: shop.id, status: "DRAFT" } }),
            ]);
            const sent = await sendWeeklyReport(shop.owner.email!, shop.name, {
                views: c.PAGE_VIEW,
                contacts: c.WHATSAPP_TAP + c.CALL_TAP + c.DIRECTIONS_TAP,
                scans: c.QR_SCAN,
                messages,
                drafts,
            });
            if (sent) reports++;
        }
    }

    await prisma.otp.deleteMany({ where: { createdAt: { lt: daysAgo(2) } } });
    await prisma.rateLimit.deleteMany({ where: { windowStart: { lt: daysAgo(2) } } });
    return { published, autopilot, waiting: shops.length - autopilot, reports };
});
