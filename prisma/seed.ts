import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
    console.log("🌱 Seeding database...");

    // Seed subscription plans
    const plans = [
        {
            name: "Starter",
            priceMonth: 2999_00,  // ₹2,999 in paise
            priceYear: 29990_00,  // ₹29,990 in paise
            postLimit: 10,
            citations: 5,
            features: ["10 AI Posts/month", "AI Review Replies", "Magic QR", "Email Support"],
            popular: false,
        },
        {
            name: "Growth",
            priceMonth: 4999_00,
            priceYear: 49990_00,
            postLimit: 25,
            citations: 20,
            features: ["25 AI Posts/month", "Unlimited AI Replies", "Competitor Analysis", "Magic QR", "Priority Support"],
            popular: true,
        },
        {
            name: "Pro",
            priceMonth: 9999_00,
            priceYear: 99990_00,
            postLimit: -1,  // unlimited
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
        console.log(`  ✅ Plan: ${plan.name}`);
    }

    // Ensure admin user exists (phone: 7738786485)
    const adminPhone = "7738786485";
    const adminUser = await prisma.user.findUnique({ where: { phone: adminPhone } });
    if (adminUser) {
        if (adminUser.role !== "ADMIN") {
            await prisma.user.update({
                where: { phone: adminPhone },
                data: { role: "ADMIN" },
            });
            console.log(`  ✅ Set ${adminPhone} as ADMIN`);
        } else {
            console.log(`  ✅ ${adminPhone} already ADMIN`);
        }
    } else {
        await prisma.user.create({
            data: {
                phone: adminPhone,
                role: "ADMIN",
                coinBalance: 10000,
            },
        });
        console.log(`  ✅ Created admin user: ${adminPhone}`);
    }

    console.log("\n🎉 Seeding complete!");
}

main()
    .catch((e) => {
        console.error("Seed error:", e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
