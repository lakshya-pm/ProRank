// Temporary script to set admin role
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
    // First find the user
    const user = await prisma.user.findUnique({
        where: { phone: "7738786485" },
    });
    
    if (!user) {
        console.log("User not found with phone 7738786485. Listing all users:");
        const users = await prisma.user.findMany({ select: { id: true, phone: true, role: true, name: true } });
        console.table(users);
        return;
    }
    
    console.log("Found user:", user.id, user.phone, "current role:", user.role);
    
    const updated = await prisma.user.update({
        where: { id: user.id },
        data: { role: "ADMIN" },
    });
    
    console.log("✅ Updated to ADMIN:", updated.id, updated.phone, updated.role);
}

main().catch(e => { console.error("Error:", e.message); }).finally(() => prisma.$disconnect());
