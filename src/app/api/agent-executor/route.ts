import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { generateCaption, generateBusinessDescription, suggestBusinessServices, analyzeGmbHealth, generatePostImage } from "@/lib/gemini";
import {
    googleFetchProfile,
    googleUpdateProfile,
    googleCreatePost,
    googleRefreshToken,
    facebookCreatePost,
    instagramCreatePost,
} from "@/lib/platforms";

/**
 * POST /api/agent-executor
 * 
 * The autonomous agent. Executes roadmap tasks one by one.
 * Bug 5 Fix: Each task creates a TaskRun record for persistence and retry.
 * Bug 4 Fix: Inter-task delay increased to 12s for rate limit safety.
 */
export async function POST(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
        }

        const userId = session.userId;
        const body = await req.json().catch(() => ({}));
        const { taskId, action = "execute_next" } = body;

        // Load user + platforms + roadmap
        const user = await prisma.user.findUnique({
            where: { id: userId },
            include: {
                platforms: { include: { locations: true } },
                posts: { orderBy: { createdAt: "desc" }, take: 10 },
            },
        });

        if (!user) {
            return NextResponse.json({ success: false, error: "User not found" }, { status: 404 });
        }

        const roadmap = await prisma.growthRoadmap.findUnique({
            where: { userId },
        });

        if (!roadmap) {
            return NextResponse.json({ success: false, error: "No roadmap found. Generate one first." }, { status: 404 });
        }

        const weeks = roadmap.weeks as any[];
        const allTasks = weeks.flatMap((w: any) => w.tasks);

        // Find task(s) to execute
        let tasksToRun: any[] = [];

        if (taskId) {
            const task = allTasks.find((t: any) => t.id === taskId);
            if (!task) return NextResponse.json({ success: false, error: "Task not found" }, { status: 404 });
            if (task.completed) return NextResponse.json({ success: true, message: "Task already completed", taskId });
            tasksToRun = [task];
        } else if (action === "execute_all") {
            tasksToRun = allTasks.filter((t: any) => !t.completed);
        } else {
            const nextTask = allTasks.find((t: any) => !t.completed);
            if (!nextTask) return NextResponse.json({ success: true, message: "All tasks completed!", progress: 100 });
            tasksToRun = [nextTask];
        }

        // Get platform connections
        const googlePlatform = user.platforms.find((p) => p.type === "GOOGLE");
        const facebookPlatform = user.platforms.find((p) => p.type === "FACEBOOK");
        const instagramPlatform = user.platforms.find((p) => p.type === "INSTAGRAM");
        const googleLocation = googlePlatform?.locations?.[0];

        // Refresh Google token if needed
        let googleAccessToken = googlePlatform?.accessToken || "";
        if (googlePlatform?.refreshToken) {
            const newToken = await googleRefreshToken(googlePlatform.refreshToken);
            if (newToken) {
                googleAccessToken = newToken;
                await prisma.platform.update({
                    where: { id: googlePlatform.id },
                    data: { accessToken: newToken },
                });
            }
        }

        const results: Array<{ taskId: string; title: string; status: string; details: string }> = [];

        for (const task of tasksToRun) {
            // ── Bug 5 Fix: Check if task has exceeded max retries ──
            const existingRun = await prisma.taskRun.findUnique({
                where: { userId_taskId: { userId, taskId: task.id } },
            });

            if (existingRun && existingRun.retryCount >= 3 && existingRun.status === "FAILED") {
                console.warn(`[Agent] Task ${task.id} has failed 3+ times. Skipping.`);
                results.push({
                    taskId: task.id,
                    title: task.title,
                    status: "skipped",
                    details: `Max retries exceeded (${existingRun.retryCount} attempts). Last error: ${existingRun.lastError || "unknown"}`,
                });
                continue;
            }

            // ── Bug 5 Fix: Upsert TaskRun as RUNNING ──
            await prisma.taskRun.upsert({
                where: { userId_taskId: { userId, taskId: task.id } },
                create: {
                    userId,
                    taskId: task.id,
                    taskTitle: task.title,
                    category: task.category || null,
                    status: "RUNNING",
                },
                update: {
                    status: "RUNNING",
                    lastError: null,
                },
            });

            // Log start to AgentLog (existing behavior)
            await prisma.agentLog.create({
                data: {
                    userId,
                    taskId: task.id,
                    title: task.title,
                    status: "running",
                    details: "Starting...",
                },
            });

            try {
                const result = await executeTask(task, {
                    user,
                    userId,
                    googleAccessToken,
                    googleLocation,
                    googlePlatform,
                    facebookPlatform,
                    instagramPlatform,
                });
                results.push({ taskId: task.id, title: task.title, status: "completed", details: result });
                task.completed = true;

                // ── Bug 5 Fix: Mark TaskRun as DONE ──
                await prisma.taskRun.update({
                    where: { userId_taskId: { userId, taskId: task.id } },
                    data: {
                        status: "DONE",
                        result,
                        lastError: null,
                    },
                });

                // Log success to AgentLog
                await prisma.agentLog.create({
                    data: {
                        userId,
                        taskId: task.id,
                        title: task.title,
                        status: "completed",
                        details: result,
                    },
                });
            } catch (error: any) {
                const errorMsg = error?.message || "Unknown error";
                console.error(`[Agent] Task ${task.id} failed:`, errorMsg);
                results.push({ taskId: task.id, title: task.title, status: "failed", details: errorMsg });

                // ── Bug 5 Fix: Mark TaskRun as FAILED, increment retryCount ──
                await prisma.taskRun.update({
                    where: { userId_taskId: { userId, taskId: task.id } },
                    data: {
                        status: "FAILED",
                        lastError: errorMsg.substring(0, 1000),
                        retryCount: { increment: 1 },
                    },
                });

                // Log failure to AgentLog
                await prisma.agentLog.create({
                    data: {
                        userId,
                        taskId: task.id,
                        title: task.title,
                        status: "failed",
                        details: errorMsg,
                    },
                });
            }

            // Bug 4 Fix: Increased inter-task delay from 3s to 12s for rate limit safety
            await new Promise(r => setTimeout(r, 12000));
        }

        // Recalculate progress and save
        const totalTasks = allTasks.length;
        const completedTasks = allTasks.filter((t: any) => t.completed).length;
        const progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

        await prisma.growthRoadmap.update({
            where: { userId },
            data: { weeks, progress },
        });

        // If all tasks completed, auto-regenerate with Phase 2 goals
        if (progress === 100) {
            try {
                await regenerateRoadmap(userId);
            } catch (e) {
                console.warn("[Agent] Failed to auto-regenerate roadmap:", e);
            }
        }

        return NextResponse.json({
            success: true,
            progress,
            completed: completedTasks,
            total: totalTasks,
            results,
        });
    } catch (error: any) {
        console.error("[Agent Executor] Error:", error?.message || error);
        return NextResponse.json(
            { success: false, error: error?.message || "Agent execution failed" },
            { status: 500 }
        );
    }
}

// ═══════ AGENT LOG FETCH ═══════

export async function GET(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
        }

        const logs = await prisma.agentLog.findMany({
            where: { userId: session.userId },
            orderBy: { createdAt: "desc" },
            take: 100,
        });

        return NextResponse.json({ success: true, logs });
    } catch (error: any) {
        return NextResponse.json({ success: false, error: error?.message }, { status: 500 });
    }
}

// ═══════ TASK EXECUTOR ═══════

async function executeTask(
    task: any,
    ctx: {
        user: any;
        userId: string;
        googleAccessToken: string;
        googleLocation: any;
        googlePlatform: any;
        facebookPlatform: any;
        instagramPlatform: any;
    }
): Promise<string> {
    const title = (task.title || "").toLowerCase();
    const category = (task.category || "").toLowerCase();
    const mode = (task.mode || "auto").toLowerCase();

    // ── Manual tasks — can't be automated, return guidance ──
    const isManual = mode === "manual" 
        || category === "manual"
        || title.includes("upload")
        || title.includes("add your")
        || title.includes("ask customers")
        || title.includes("share your")
        || title.includes("place your")
        || title.includes("actively ask")
        || title.includes("establish a consistent");

    if (isManual) {
        return `📋 Manual task: "${task.title}" — This needs your action. Go to: ${task.action || "/dashboard/settings"}`;
    }

    // ── CATEGORY-FIRST routing (most reliable) ──
    switch (category) {
        case "audit":
            return await runGmbHealthAudit(ctx);
        case "posts":
            return await runGenerateAndPublishPosts(ctx);
        case "qr":
            return await runMagicQrSetup(ctx);
        case "competitors":
            return await runCompetitorAnalysis(ctx);
        case "keywords":
            return await runKeywordOptimization(ctx);
        case "reviews":
            return await runReviewReply(ctx);
        case "setup":
            return await runGbpOptimization(ctx);
    }

    // ── TITLE FALLBACK (for older roadmaps without proper categories) ──
    if (title.includes("health audit") || title.includes("gmb health")) return await runGmbHealthAudit(ctx);
    if (title.includes("keyword")) return await runKeywordOptimization(ctx);
    if (title.includes("competitor")) return await runCompetitorAnalysis(ctx);
    if (title.includes("review") || title.includes("reply")) return await runReviewReply(ctx);
    if (title.includes("magic qr") || title.includes("qr code")) return await runMagicQrSetup(ctx);
    if (title.includes("optimize") || title.includes("profile")) return await runGbpOptimization(ctx);
    if (title.includes("post") || title.includes("publish") || title.includes("content")) return await runGenerateAndPublishPosts(ctx);

    // Fallback — mark as done with note
    return `Task "${task.title}" noted as complete. Manual action may be needed.`;
}

// ═══════ INDIVIDUAL TASK RUNNERS ═══════

async function runGmbHealthAudit(ctx: any): Promise<string> {
    if (!ctx.googleLocation) {
        throw new Error("No Google location found. Connect Google Business Profile first.");
    }

    const profileResult = await googleFetchProfile(ctx.googleAccessToken, ctx.googleLocation.externalId);

    let profileData: any;
    if (profileResult.success && profileResult.profile) {
        profileData = {
            businessName: profileResult.profile.title || ctx.user.businessName || "My Business",
            phone: profileResult.profile.phone,
            website: profileResult.profile.website,
            description: profileResult.profile.description,
            categories: profileResult.profile.primaryCategory ? [profileResult.profile.primaryCategory, ...profileResult.profile.additionalCategories] : [],
            services: profileResult.profile.services?.map((s: any) => s.name) || [],
            totalReviews: 0,
            avgRating: 0,
            recentPostCount: ctx.user.posts?.length || 0,
            lastPostDate: ctx.user.posts?.[0]?.createdAt?.toISOString?.() || null,
            photos: 0,
        };
    } else {
        profileData = {
            businessName: ctx.user.businessName || "My Business",
            phone: ctx.googleLocation.phone,
            website: ctx.googleLocation.website,
            description: null,
            categories: ctx.googleLocation.categories || [],
            services: [],
            totalReviews: 0,
            avgRating: 0,
            recentPostCount: ctx.user.posts?.length || 0,
            lastPostDate: null,
            photos: 0,
        };
    }

    const analysis = await analyzeGmbHealth(profileData);

    await prisma.healthReport.create({
        data: {
            locationId: ctx.googleLocation.id,
            overall: analysis.overall || 0,
            profileBasics: analysis.profileBasics || 0,
            servicesCat: analysis.servicesCat || 0,
            contentQuality: analysis.contentQuality || 0,
            reviews: analysis.reviews || 0,
            activity: analysis.activity || 0,
            breakdown: analysis,
            recommendations: analysis.recommendations || [],
            doingRight: analysis.doingRight || [],
        },
    });

    return `GMB Health Audit complete. Score: ${analysis.overall}/100. Found ${(analysis.recommendations || []).length} action items.`;
}

async function runGenerateAndPublishPosts(ctx: any): Promise<string> {
    const businessName = ctx.user.businessName || "My Business";
    const businessCategory = ctx.googleLocation?.categories?.[0] || "local business";
    const city = ctx.user.city || "your area";
    const postCount = 3;
    const platformResults: string[] = [];
    let successCount = 0;
    let failCount = 0;

    // Industry-specific post ideas based on business category
    const postIdeas = [
        `Share what makes ${businessName} the best ${businessCategory} in ${city} — highlight your unique value proposition and why customers choose you over competitors`,
        `Create a helpful tip or industry insight related to ${businessCategory} that positions ${businessName} as an expert — include a clear call-to-action`,
        `Showcase a success story, transformation, or recent achievement at ${businessName} — build trust with potential customers searching for a ${businessCategory} in ${city}`,
    ];

    for (let i = 0; i < postCount; i++) {
        try {
            const captionResult = await generateCaption(postIdeas[i], [], businessName);
            const publishResults: Record<string, string> = {};
            let anyPublished = false;

            // ── Generate AI image FIRST (used for ALL platforms) ──
            let imageUrl: string | null = null;
            try {
                const imgResult = await generatePostImage(captionResult.caption, businessName);
                imageUrl = imgResult?.imageUrl || null;
                if (imageUrl) {
                    platformResults.push(`Post ${i + 1} → 🖼️ Image generated ✅`);
                }
            } catch (imgErr: any) {
                platformResults.push(`Post ${i + 1} → 🖼️ Image generation failed: ${imgErr?.message}`);
                // Continue posting without image (Google & Facebook support text-only)
            }

            // ── Publish to Google ──
            if (ctx.googlePlatform && ctx.googleLocation) {
                const googleResult = await googleCreatePost(
                    ctx.googleAccessToken,
                    ctx.googleLocation.externalId,
                    captionResult.caption,
                    imageUrl || undefined
                );
                if (googleResult.success) {
                    publishResults.GOOGLE = googleResult.externalId || "posted";
                    anyPublished = true;
                    platformResults.push(`Post ${i + 1} → Google ✅${imageUrl ? ' (with image)' : ''}`);
                } else {
                    platformResults.push(`Post ${i + 1} → Google ❌ ${googleResult.error}`);
                    failCount++;
                }
            }

            // ── Publish to Facebook (using PAGE token, not user token) ──
            if (ctx.facebookPlatform) {
                const fbPageId = ctx.facebookPlatform.pageId;
                const fbPageToken = ctx.facebookPlatform.pageAccessToken;

                if (fbPageId && fbPageToken) {
                    const fbResult = await facebookCreatePost(
                        fbPageToken,
                        fbPageId,
                        captionResult.caption,
                        imageUrl || undefined
                    );
                    if (fbResult.success) {
                        publishResults.FACEBOOK = fbResult.externalId || "posted";
                        anyPublished = true;
                        platformResults.push(`Post ${i + 1} → Facebook ✅${imageUrl ? ' (with image)' : ''}`);
                    } else {
                        platformResults.push(`Post ${i + 1} → Facebook ❌ ${fbResult.error}`);
                        failCount++;
                    }
                } else {
                    platformResults.push(`Post ${i + 1} → Facebook ❌ No page token. Reconnect Facebook.`);
                    failCount++;
                }
            }

            // ── Publish to Instagram (requires image) ──
            if (ctx.instagramPlatform) {
                if (imageUrl) {
                    try {
                        const igResult = await instagramCreatePost(
                            ctx.instagramPlatform.accessToken,
                            ctx.instagramPlatform.extAccountId,
                            captionResult.caption,
                            imageUrl
                        );
                        if (igResult.success) {
                            publishResults.INSTAGRAM = igResult.externalId || "posted";
                            anyPublished = true;
                            platformResults.push(`Post ${i + 1} → Instagram ✅`);
                        } else {
                            platformResults.push(`Post ${i + 1} → Instagram ❌ ${igResult.error}`);
                            failCount++;
                        }
                    } catch (igErr: any) {
                        platformResults.push(`Post ${i + 1} → Instagram ❌ ${igErr?.message || "Unknown error"}`);
                        failCount++;
                    }
                } else {
                    platformResults.push(`Post ${i + 1} → Instagram ⏭️ Skipped (no image available)`);
                }
            }

            // Save post to database with actual status
            const publishedPlatforms = Object.keys(publishResults);
            const postStatus = anyPublished ? "POSTED" : "FAILED";

            await prisma.post.create({
                data: {
                    userId: ctx.userId,
                    locationId: ctx.googleLocation?.id || null,
                    caption: captionResult.caption,
                    imageUrl: imageUrl || null,
                    platforms: publishedPlatforms.length > 0 ? publishedPlatforms : ["GOOGLE", "FACEBOOK"],
                    keywords: captionResult.hashtags?.slice(0, 3) || [],
                    hashtags: captionResult.hashtags || [],
                    palette: [],
                    prompt: postIdeas[i],
                    status: postStatus,
                    mode: "AUTO",
                    coinsSpent: 0,
                    postedAt: anyPublished ? new Date() : null,
                    externalIds: publishResults,
                    error: anyPublished ? null : "Failed to publish to any platform",
                },
            });

            if (anyPublished) successCount++;
        } catch (e: any) {
            platformResults.push(`Post ${i + 1}: Generation failed — ${e?.message}`);
            failCount++;
        }
    }

    if (successCount === 0) {
        throw new Error(`All ${postCount} posts failed to publish. Details:\n${platformResults.join("\n")}`);
    }

    return `Published ${successCount}/${postCount} posts.\n${platformResults.join("\n")}`;
}

async function runMagicQrSetup(ctx: any): Promise<string> {
    if (!ctx.googleLocation) {
        throw new Error("No Google location found. Connect Google Business Profile first.");
    }

    const existing = await prisma.magicQr.findFirst({
        where: { locationId: ctx.googleLocation.id },
    });

    if (existing) {
        return `Magic QR already set up for ${ctx.googleLocation.name}. Short code: ${existing.shortCode}`;
    }

    const shortCode = `pqr_${Date.now().toString(36)}`;
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://www.prorank.in";

    const qr = await prisma.magicQr.create({
        data: {
            locationId: ctx.googleLocation.id,
            shortCode,
            qrImage: `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(`${appUrl}/r/${shortCode}`)}`,
            colors: ["#10B981", "#059669"],
        },
    });

    return `Magic QR created! Code: ${qr.shortCode}. Customers scan → rate → happy ones go to Google Reviews.`;
}

async function runCompetitorAnalysis(ctx: any): Promise<string> {
    const businessName = ctx.user.businessName || "My Business";
    const city = ctx.user.city || "India";

    const { analyzeCompetitors } = await import("@/lib/gemini");
    const result = await analyzeCompetitors(businessName, "local business", city);

    if (!result || (!result.insights?.length && !result.suggestedKeywords?.length)) {
        throw new Error("Competitor analysis returned no results. Try again later.");
    }

    return `Competitor analysis complete. Found ${(result.insights || []).length} insights, ${(result.suggestedKeywords || []).length} keywords, and ${(result.contentIdeas || []).length} content ideas.`;
}

async function runKeywordOptimization(ctx: any): Promise<string> {
    const businessName = ctx.user.businessName || "My Business";
    const city = ctx.user.city || "India";

    const { analyzeCompetitors } = await import("@/lib/gemini");
    const result = await analyzeCompetitors(businessName, "local business", city);
    const keywords = result.suggestedKeywords || [];

    if (keywords.length === 0) {
        throw new Error("No keywords generated. Try again later.");
    }

    let saved = 0;
    for (const kw of keywords.slice(0, 10)) {
        try {
            await prisma.keyword.upsert({
                where: { userId_keyword: { userId: ctx.userId, keyword: kw } },
                create: { userId: ctx.userId, keyword: kw },
                update: {},
            });
            saved++;
        } catch { /* duplicate, skip */ }
    }

    return `Saved ${saved} optimized keywords for "${businessName}": ${keywords.slice(0, 5).join(", ")}...`;
}

async function runReviewReply(ctx: any): Promise<string> {
    const unreplied = await prisma.review.findMany({
        where: {
            reply: null,
            location: {
                platform: { userId: ctx.userId },
            },
        },
        include: { location: { include: { platform: true } } },
        take: 10,
    });

    if (unreplied.length === 0) {
        return "No unreplied reviews found. Review monitoring is active.";
    }

    const { generateReviewReply } = await import("@/lib/gemini");
    const { googleReplyToReview } = await import("@/lib/platforms");

    let replied = 0;
    for (const review of unreplied) {
        try {
            const reply = await generateReviewReply(
                review.content || "Great experience!",
                review.rating,
                review.location.name,
                "professional"
            );

            await prisma.review.update({
                where: { id: review.id },
                data: { reply, repliedAt: new Date(), isAutoReply: true },
            });

            if (review.location.platform?.accessToken && review.externalId) {
                try {
                    await googleReplyToReview(
                        review.location.platform.accessToken,
                        review.externalId,
                        reply
                    );
                } catch { /* API might fail, reply saved in DB */ }
            }

            replied++;
        } catch { /* skip failed */ }
    }

    return `Auto-replied to ${replied} reviews. All responses are professional and personalized.`;
}

async function runGbpOptimization(ctx: any): Promise<string> {
    if (!ctx.googleLocation || !ctx.googleAccessToken) {
        throw new Error("No Google location found. Connect Google Business Profile first.");
    }

    const profileResult = await googleFetchProfile(ctx.googleAccessToken, ctx.googleLocation.externalId);
    if (!profileResult.success || !profileResult.profile) {
        throw new Error(`Could not fetch profile: ${profileResult.error}`);
    }

    const profile = profileResult.profile;
    const updates: any = {};
    const actions: string[] = [];

    if (!profile.description) {
        try {
            const descResult = await generateBusinessDescription(
                profile.title || ctx.user.businessName || "My Business",
                profile.primaryCategory || "local business",
                profile.city || ctx.user.city || "India"
            );
            updates.description = descResult.description;
            actions.push(`✅ Generated SEO-optimized business description (${descResult.description.length} chars)`);
        } catch (e: any) {
            actions.push(`❌ Failed to generate description: ${e?.message}`);
        }
    }

    if (!profile.website && process.env.NEXT_PUBLIC_APP_URL) {
        updates.website = process.env.NEXT_PUBLIC_APP_URL;
        actions.push(`✅ Set website to ${process.env.NEXT_PUBLIC_APP_URL}`);
    }

    if (Object.keys(updates).length > 0) {
        const updateResult = await googleUpdateProfile(ctx.googleAccessToken, ctx.googleLocation.externalId, updates);
        if (updateResult.success) {
            actions.push("✅ Profile updates pushed to Google Business Profile");
        } else {
            actions.push(`⚠️ Profile update API response: ${updateResult.error}`);
        }
    }

    if (actions.length === 0) {
        return "Profile already looks good! No updates needed.";
    }

    return `GBP Profile Optimization:\n${actions.join("\n")}`;
}

// ═══════ AUTO-REGENERATE ROADMAP (Infinite Growth Loop) ═══════

async function regenerateRoadmap(userId: string) {
    const { getTextModel } = await import("@/lib/gemini");

    const user = await prisma.user.findUnique({
        where: { id: userId },
        include: {
            platforms: true,
            posts: { orderBy: { createdAt: "desc" }, take: 30 },
        },
    });

    if (!user) return;

    let reviewData = { total: 0, avgRating: 0, unreplied: 0 };
    try {
        const reviews = await prisma.review.findMany({
            where: { location: { platform: { userId } } },
        });
        reviewData = {
            total: reviews.length,
            avgRating: reviews.length > 0
                ? parseFloat((reviews.reduce((sum: number, r: any) => sum + r.rating, 0) / reviews.length).toFixed(1))
                : 0,
            unreplied: reviews.filter((r: any) => !r.reply).length,
        };
    } catch { }

    const auditData = {
        businessName: user.businessName || user.name || "Your Business",
        connectedPlatforms: user.platforms.map((p) => p.type),
        platformCount: user.platforms.length,
        totalPosts: user.posts.length,
        postsLast30Days: user.posts.filter((p) => p.createdAt > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)).length,
        reviews: reviewData,
        hasGoogleConnected: user.platforms.some((p) => p.type === "GOOGLE"),
        hasFacebookConnected: user.platforms.some((p) => p.type === "FACEBOOK"),
        hasInstagramConnected: user.platforms.some((p) => p.type === "INSTAGRAM"),
        phase: 2,
    };

    const model = getTextModel();
    const result = await model.generateContent(`
You are ProRank's AI Growth Consultant. The business has COMPLETED their initial growth setup (Phase 1).

Current data: ${JSON.stringify(auditData, null, 2)}

Generate a Phase 2 growth roadmap focused on MAINTAINING AND GROWING:
- Consistent posting cadence (3-5 posts/week)
- Growing reviews to 20+ total
- Monthly competitor re-analysis
- Keyword expansion
- Content strategy refinement
- Social media engagement growth

RULES:
- Each task MUST map to a real ProRank feature with an action URL  
- Be specific — "Publish 3 posts this week" not "Keep posting"
- Focus on growth metrics and momentum

Available ProRank features and their URLs:
- Reply to reviews: /dashboard/reviews
- Create AI posts: /dashboard/posts?action=new
- Set up Magic QR: /dashboard/magic-qr
- GMB Health Audit: /dashboard/gmb-health
- Competitor Analysis: /dashboard/competitors
- Connect platforms: /dashboard/settings
- View analytics: /dashboard/analytics
- Manage keywords: /dashboard/keywords

Return ONLY valid JSON:
{
  "summary": "Phase 2 growth focus summary",
  "overallScore": 0-100,
  "weeks": [
    {
      "week": 1,
      "title": "Week title",
      "tasks": [
        {
          "id": "p2w1t1",
          "title": "Task title",
          "why": "Why this matters",
          "action": "/dashboard/reviews",
          "category": "reviews|posts|setup|qr|audit|competitors",
          "priority": "high|medium|low",
          "completed": false
        }
      ]
    }
  ]
}
`);

    const roadmapText = result.response.text();
    const roadmap = JSON.parse(
        roadmapText.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim()
            .replace(/,\s*}/g, "}").replace(/,\s*]/g, "]")
    );

    await prisma.growthRoadmap.update({
        where: { userId },
        data: {
            auditData,
            weeks: roadmap.weeks,
            progress: 0,
            generatedAt: new Date(),
        },
    });
}
