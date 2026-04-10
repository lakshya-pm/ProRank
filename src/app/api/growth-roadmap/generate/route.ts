import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getTextModel } from "@/lib/gemini";

export async function POST(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
        }

        const userId = session.userId;

        // Gather real business data from user's account
        const user = await prisma.user.findUnique({
            where: { id: userId },
            include: {
                platforms: { include: { locations: true } },
                posts: { orderBy: { createdAt: "desc" }, take: 30 },
            },
        });

        if (!user) {
            return NextResponse.json({ success: false, error: "User not found" }, { status: 404 });
        }

        // Pull business category from Google Location
        const googlePlatform = user.platforms.find((p) => p.type === "GOOGLE");
        const googleLocation = googlePlatform?.locations?.[0];
        const businessCategory = googleLocation?.categories?.[0] || "local business";

        // Fetch review data
        let reviewData = { total: 0, avgRating: 0, unreplied: 0 };
        try {
            const reviews = await prisma.review.findMany({
                where: { location: { platform: { userId } } },
            });
            const unreplied = reviews.filter((r: any) => !r.reply);
            reviewData = {
                total: reviews.length,
                avgRating: reviews.length > 0
                    ? parseFloat((reviews.reduce((sum: number, r: any) => sum + r.rating, 0) / reviews.length).toFixed(1))
                    : 0,
                unreplied: unreplied.length,
            };
        } catch { }

        // Fetch latest health report score
        let gmbHealthScore = 0;
        try {
            if (googleLocation) {
                const latestReport = await prisma.healthReport.findFirst({
                    where: { locationId: googleLocation.id },
                    orderBy: { generatedAt: "desc" },
                });
                gmbHealthScore = latestReport?.overall || 0;
            }
        } catch { }

        // Build comprehensive audit snapshot
        const auditData = {
            businessName: user.businessName || user.name || "Your Business",
            businessCategory,
            city: user.city || googleLocation?.address || "India",
            connectedPlatforms: user.platforms.map((p) => p.type),
            platformCount: user.platforms.length,
            totalPosts: user.posts.length,
            postsLast30Days: user.posts.filter(
                (p) => p.createdAt > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
            ).length,
            reviews: reviewData,
            gmbHealthScore,
            hasPhone: !!googleLocation?.phone,
            hasWebsite: !!googleLocation?.website,
            hasDescription: false, // Will be checked by agent
            hasGoogleConnected: user.platforms.some((p) => p.type === "GOOGLE"),
            hasFacebookConnected: user.platforms.some((p) => p.type === "FACEBOOK"),
            hasInstagramConnected: user.platforms.some((p) => p.type === "INSTAGRAM"),
        };

        // Generate roadmap via Gemini with strict, industry-aware prompt
        const model = getTextModel();
        const result = await model.generateContent(`
You are ProRank's AI Growth Consultant — an expert in Google Maps ranking, local SEO, review management, and social media for Indian businesses.

A ${businessCategory} business called "${auditData.businessName}" in ${auditData.city} just connected to ProRank.

CURRENT STATE:
- GMB Health Score: ${gmbHealthScore}/100
- Connected: ${auditData.connectedPlatforms.join(", ") || "None"}
- Total posts published: ${auditData.totalPosts}
- Posts in last 30 days: ${auditData.postsLast30Days}
- Google Reviews: ${reviewData.total} (avg ${reviewData.avgRating}★), ${reviewData.unreplied} unreplied
- Phone on profile: ${auditData.hasPhone ? "Yes" : "NO — CRITICAL"}
- Website on profile: ${auditData.hasWebsite ? "Yes" : "NO — CRITICAL"}
${!auditData.hasGoogleConnected ? "- ⚠️ Google Business Profile NOT connected!" : ""}
${!auditData.hasFacebookConnected ? "- ⚠️ Facebook NOT connected!" : ""}
${!auditData.hasInstagramConnected ? "- ⚠️ Instagram NOT connected!" : ""}

GENERATE a 4-phase growth roadmap with MEASURABLE TARGETS specific to a ${businessCategory}.
Each phase represents a progressive goal. The AI agent executes AUTOMATED tasks instantly.

CRITICAL — TASK MODES:
Each task MUST have a "mode" field that is either "auto" or "manual".
- "auto" = The AI agent will execute this task automatically (e.g., generate posts, run audit, reply to reviews)
- "manual" = The user must do this themselves (e.g., add phone number, upload photos, connect a platform)

AUTOMATED tasks MUST ONLY use these categories: "audit", "posts", "qr", "competitors", "keywords", "reviews", "setup"
MANUAL tasks use category "manual" and their action is a URL where the user should go.

STRICT RULES:
1. Each phase MUST have EXACTLY 4 tasks (no more, no less)
2. Phase numbers must be 1, 2, 3, 4 — no duplicates
3. Task IDs must be unique: "p1t1", "p1t2", ..., "p4t4"
4. NO overlapping/duplicate tasks — each task must be distinct across ALL phases
5. Phase 1 should have 2-3 automated + 1-2 manual tasks (quick automated wins + essential manual setup)
6. Phase 2-4 should be mostly automated (3 auto + 1 manual)
7. The "why" field MUST include a specific stat relevant to ${businessCategory} businesses
8. If reviews = 0, Phase 1 MUST include QR setup (automated) as HIGH priority

PHASE THEMES:
- Phase 1: "Foundation & Quick Wins" — Run audit, first posts, QR setup + manual fixes (phone, photos)
- Phase 2: "Content & Reputation" — More posts, keywords, encourage reviews
- Phase 3: "Competitive Edge" — Competitor analysis, profile optimization, targeted content
- Phase 4: "Scale & Measure" — Re-audit, advanced content, review management routine

Return ONLY valid JSON (no markdown, no code blocks):
{
  "summary": "2-line personalized status summary mentioning ${auditData.businessName} and specific gaps",
  "overallScore": ${gmbHealthScore > 0 ? gmbHealthScore : "0-100 estimated from the data above"},
  "weeks": [
    {
      "week": 1,
      "title": "Phase 1: Foundation & Quick Wins",
      "tasks": [
        {
          "id": "p1t1",
          "title": "Run AI Health Audit on Your Google Business Profile",
          "why": "Identifies exactly what to fix — ${businessCategory} businesses with complete profiles get 70% more clicks",
          "action": "/dashboard/gmb-health",
          "category": "audit",
          "priority": "high",
          "mode": "auto",
          "completed": false
        },
        {
          "id": "p1t2",
          "title": "Add Your Phone Number & Business Photos",
          "why": "Manual step — ${businessCategory} listings with photos get 42% more direction requests",
          "action": "https://business.google.com",
          "category": "manual",
          "priority": "high",
          "mode": "manual",
          "completed": false
        }
      ]
    }
  ]
}

AUTOMATED CATEGORY-TO-ACTION mapping:
- "audit" → Runs AI GMB Health Audit (action: /dashboard/gmb-health)
- "posts" → Generates 3 AI posts WITH IMAGES, publishes to Google + Facebook + Instagram
- "qr" → Creates Magic QR code for smart review collection
- "competitors" → Runs AI competitor analysis for ${businessCategory} in ${auditData.city}
- "keywords" → Generates and saves local SEO keywords for ${businessCategory}
- "reviews" → Auto-generates AI replies to all unreplied Google reviews
- "setup" → Optimizes GBP description and services via AI

MANUAL TASK EXAMPLES (category: "manual"):
- Add phone number to GBP (action: "https://business.google.com")
- Upload business photos (action: "https://business.google.com")
- Share Magic QR at store (action: "/dashboard/magic-qr")
- Ask 5 customers for reviews (action: "/dashboard/magic-qr")
`);

        const roadmapText = result.response.text()
            .replace(/```json\n?/g, "").replace(/```\n?/g, "").trim()
            .replace(/,\s*}/g, "}").replace(/,\s*]/g, "]");

        const roadmap = JSON.parse(roadmapText);

        // Enforce exactly 4 weeks, no duplicates
        if (!roadmap.weeks || roadmap.weeks.length !== 4) {
            throw new Error("Roadmap must have exactly 4 weeks. Got: " + (roadmap.weeks?.length || 0));
        }

        // Deduplicate weeks by number (just in case)
        const seenWeeks = new Set<number>();
        roadmap.weeks = roadmap.weeks.filter((w: any) => {
            if (seenWeeks.has(w.week)) return false;
            seenWeeks.add(w.week);
            return true;
        });

        // Validate task IDs are unique
        const allIds = new Set<string>();
        for (const week of roadmap.weeks) {
            for (const task of week.tasks) {
                if (allIds.has(task.id)) {
                    task.id = `${task.id}_${Date.now()}`; // Fix duplicate IDs
                }
                allIds.add(task.id);
                task.completed = false; // Force all to incomplete
            }
        }

        // Save to database (upsert)
        const saved = await prisma.growthRoadmap.upsert({
            where: { userId },
            create: {
                userId,
                auditData,
                weeks: roadmap.weeks,
                progress: 0,
            },
            update: {
                auditData,
                weeks: roadmap.weeks,
                progress: 0,
                generatedAt: new Date(),
            },
        });

        return NextResponse.json({
            success: true,
            id: saved.id,
            summary: roadmap.summary,
            overallScore: roadmap.overallScore,
            auditData,
            weeks: roadmap.weeks,
        });
    } catch (error: any) {
        console.error("[growth-roadmap/generate] Error:", error?.message || error);
        return NextResponse.json(
            { success: false, error: error?.message || "Failed to generate roadmap" },
            { status: 500 }
        );
    }
}
