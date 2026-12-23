import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

if (!process.env.DATABASE_URL) {
    console.error("Set DATABASE_URL first (in .env, or in front of the command).");
    process.exit(1);
}

export const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

export async function run(work) {
    try {
        await work();
    } catch (error) {
        console.error(error.message || error);
        process.exitCode = 1;
    } finally {
        await prisma.$disconnect();
    }
}

/** 10 digits, or null. */
export const mobile = (text = "") => text.replace(/\D/g, "").match(/^(?:91|0)?([6-9]\d{9})$/)?.[1] ?? null;
