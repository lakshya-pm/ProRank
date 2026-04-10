import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { analyzeGmbHealth } from "@/lib/gemini";

export async function POST(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
        }

        const body = await req.json().catch(() => ({}));

        // Use user-provided data or demo data
        const profileData = {
            businessName: body.businessName || "My Business",
            phone: body.phone || null,
            website: body.website || null,
            description: body.description || null,
            categories: body.categories || [],
            services: body.services || [],
            totalReviews: body.totalReviews ?? 0,
            avgRating: body.avgRating ?? 0,
            recentPostCount: body.recentPostCount ?? 0,
            lastPostDate: body.lastPostDate || null,
            photos: body.photos ?? 0,
        };

        const analysis = await analyzeGmbHealth(profileData);

        return NextResponse.json({
            success: true,
            score: {
                overall: analysis.overall,
                profileBasics: analysis.profileBasics,
                servicesCat: analysis.servicesCat,
                contentQuality: analysis.contentQuality,
                reviews: analysis.reviews,
                activity: analysis.activity,
            },
            recommendations: analysis.recommendations || [],
            doingRight: analysis.doingRight || [],
        });
    } catch (error: any) {
        console.error("GMB audit error:", error?.message || error);
        return NextResponse.json({ success: false, error: error?.message || "Audit failed" }, { status: 500 });
    }
}
