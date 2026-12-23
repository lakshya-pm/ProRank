import prisma from "@/lib/prisma";
import { route } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";

/** Everything we hold about the owner and their businesses, as one file. Keys and tokens are left out. */
export const GET = route({ access: "user" }, async ({ user }) => {
    await rateLimit(`export:${user.id}`, 5, 3600);
    const [shops, payments, coins, subscription] = await Promise.all([
        prisma.shop.findMany({
            where: { ownerId: user.id },
            omit: { waToken: true, waPhoneId: true },
            include: {
                products: true,
                terms: true,
                scans: { orderBy: { createdAt: "asc" } },
                posts: { orderBy: { createdAt: "asc" } },
                messages: { orderBy: { createdAt: "asc" } },
                conversations: { include: { lines: { orderBy: { createdAt: "asc" } } } },
                events: { orderBy: { day: "asc" } },
                location: { select: { name: true, reviews: true } },
            },
        }),
        prisma.paymentOrder.findMany({ where: { userId: user.id, status: "PAID" }, orderBy: { createdAt: "asc" } }),
        prisma.transaction.findMany({ where: { userId: user.id }, orderBy: { createdAt: "asc" } }),
        prisma.subscription.findUnique({ where: { userId: user.id } }),
    ]);
    const { name, phone, email, createdAt } = user;
    return new Response(JSON.stringify({ exportedAt: new Date(), account: { name, phone, email, createdAt }, businesses: shops, subscription, payments, coins }, null, 2), {
        headers: { "Content-Type": "application/json", "Content-Disposition": 'attachment; filename="prorank-data.json"', "Cache-Control": "no-store" },
    });
});
