const { PrismaClient } = require("@prisma/client");
const { PrismaPg } = require("@prisma/adapter-pg");
const { Pool } = require("pg");
require("dotenv").config();

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
    console.log("Seeding database...");

    const plans = [
        {
            name: "Starter",
            priceMonth: 299900,
            priceYear: 2999000,
            postLimit: 10,
            citations: 5,
            features: ["10 AI Posts/month", "AI Review Replies", "Magic QR", "Email Support"],
            popular: false,
        },
        {
            name: "Growth",
            priceMonth: 499900,
            priceYear: 4999000,
            postLimit: 25,
            citations: 20,
            features: ["25 AI Posts/month", "Unlimited AI Replies", "Competitor Analysis", "Magic QR", "Priority Support"],
            popular: true,
        },
        {
            name: "Pro",
            priceMonth: 999900,
            priceYear: 9999000,
            postLimit: -1,
            citations: -1,
            features: ["Unlimited AI Posts", "Unlimited Replies", "Competitor Analysis", "Magic QR", "GMB Health Audit", "Dedicated Account Manager"],
            popular: false,
        },
    ];

    for (const plan of plans) {
        await prisma.plan.upsert({
            where: { name: plan.name },
            update: plan,
            create: plan,
        });
        console.log("  Plan:", plan.name);
    }

    const adminPhone = "7738786485";
    const adminUser = await prisma.user.findUnique({ where: { phone: adminPhone } });
    if (adminUser) {
        if (adminUser.role !== "ADMIN") {
            await prisma.user.update({
                where: { phone: adminPhone },
                data: { role: "ADMIN" },
            });
            console.log("  Set", adminPhone, "as ADMIN");
        } else {
            console.log(" ", adminPhone, "already ADMIN");
        }
    } else {
        await prisma.user.create({
            data: { phone: adminPhone, role: "ADMIN", coinBalance: 10000 },
        });
        console.log("  Created admin user:", adminPhone);
    }

    console.log("Seeding complete!");
}

main()
    .catch((e) => { console.error("Seed error:", e); process.exit(1); })
    .finally(async () => { await pool.end(); await prisma.$disconnect(); });
