import prisma from "@/lib/prisma";

/**
 * Check if the session user can access data belonging to targetUserId.
 * Returns true if:
 *   - sessionUserId === targetUserId (accessing own data)
 *   - sessionUser.role === "ADMIN" (admin can see everything)
 *   - targetUser.managedById === sessionUserId (franchise owner accessing their client)
 */
export async function canAccessUser(sessionUserId: string, targetUserId: string): Promise<boolean> {
    if (sessionUserId === targetUserId) return true;

    const sessionUser = await prisma.user.findUnique({
        where: { id: sessionUserId },
        select: { role: true },
    });

    if (sessionUser?.role === "ADMIN") return true;

    const targetUser = await prisma.user.findUnique({
        where: { id: targetUserId },
        select: { managedById: true },
    });

    return targetUser?.managedById === sessionUserId;
}

/**
 * Check if user is an admin
 */
export async function isAdmin(userId: string): Promise<boolean> {
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { role: true },
    });
    return user?.role === "ADMIN";
}

/**
 * Check if user is a franchise owner (or master franchise or admin)
 */
export async function isFranchise(userId: string): Promise<boolean> {
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { role: true },
    });
    return ["FRANCHISE", "MASTER_FRANCHISE", "ADMIN"].includes(user?.role || "");
}
