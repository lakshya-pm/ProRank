import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const store = globalThis as unknown as { prisma?: PrismaClient };

function create() {
    // The build has no database. The address is only used when a query runs.
    const connectionString = process.env.DATABASE_URL || "postgresql://localhost:5432/prorank";
    return new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
}

export const prisma = store.prisma ?? create();
if (process.env.NODE_ENV !== "production") store.prisma = prisma;

export default prisma;
