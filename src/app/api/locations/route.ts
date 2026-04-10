import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";

// GET - Fetch all locations for the user
export async function GET(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
        }

        const locations = await prisma.location.findMany({
            where: {
                platform: { userId: session.userId },
            },
            include: {
                _count: {
                    select: {
                        posts: true,
                        reviews: true,
                    },
                },
                reviews: {
                    select: { rating: true },
                },
            },
        });

        const result = locations.map((loc) => ({
            id: loc.id,
            name: loc.name,
            address: loc.address,
            phone: loc.phone,
            website: loc.website,
            isVerified: loc.isVerified,
            categories: loc.categories,
            postCount: loc._count.posts,
            reviewCount: loc._count.reviews,
            avgRating: loc.reviews.length > 0
                ? Math.round(loc.reviews.reduce((sum: number, r: { rating: number }) => sum + r.rating, 0) / loc.reviews.length * 10) / 10
                : 0,
        }));

        return NextResponse.json({ success: true, locations: result });
    } catch (error) {
        console.error("Fetch locations error:", error);
        return NextResponse.json({ success: false, error: "Failed to fetch locations" }, { status: 500 });
    }
}

// POST - Add a location manually
export async function POST(req: NextRequest) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
        }

        const { name, address, phone, website, categories = [] } = await req.json();

        if (!name) {
            return NextResponse.json({ success: false, error: "Location name is required" }, { status: 400 });
        }

        // Get or create a standalone platform for manual locations
        let platform = await prisma.platform.findFirst({
            where: {
                userId: session.userId,
                type: "GOOGLE",
                extAccountId: "manual",
            },
        });

        if (!platform) {
            platform = await prisma.platform.create({
                data: {
                    userId: session.userId,
                    type: "GOOGLE",
                    accessToken: "",
                    extAccountId: "manual",
                    accountName: "Manual Locations",
                },
            });
        }

        const location = await prisma.location.create({
            data: {
                platformId: platform.id,
                externalId: `manual_${Date.now()}`,
                name,
                address: address || "",
                phone: phone || null,
                website: website || null,
                categories,
            },
        });

        return NextResponse.json({ success: true, location });
    } catch (error) {
        console.error("Add location error:", error);
        return NextResponse.json({ success: false, error: "Failed to add location" }, { status: 500 });
    }
}
