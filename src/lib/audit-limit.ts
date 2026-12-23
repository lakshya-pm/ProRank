import { currentUser, isPartner } from "./auth";
import { rateLimit } from "./rate-limit";

/** Every lookup costs money, so the free check has a limit per person and, for visitors, one for everybody together. */
export async function auditLimit(ip: string, step: "find" | "run") {
    const user = await currentUser();
    if (user) {
        // Partners show the check to owners all day long.
        return rateLimit(`audit-${step}:${user.id}`, isPartner(user) ? 60 : step === "find" ? 20 : 5, 86_400, "You have used today's checks. Please come back tomorrow.");
    }
    await rateLimit(`audit-${step}:${ip}`, step === "find" ? 8 : 3, 86_400, "You have used today's free checks. Sign in to continue.");
    const everybody = Number(process.env.FREE_CHECKS_PER_DAY) || 100;
    await rateLimit(`audit-${step}:all`, step === "find" ? everybody * 4 : everybody, 86_400, "Today's free checks are used up. Please come back tomorrow, or sign in.");
}
