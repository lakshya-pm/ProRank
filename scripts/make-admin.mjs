// Makes an account an admin: npm run make-admin -- 98XXXXXXXX   (or an email address)
import { mobile, prisma, run } from "./db.mjs";

run(async () => {
    const who = (process.argv[2] || "").trim().toLowerCase();
    const phone = mobile(who);
    if (phone) {
        await prisma.user.upsert({ where: { phone }, create: { phone, role: "ADMIN" }, update: { role: "ADMIN" } });
    } else if (who.includes("@")) {
        // Email accounts are made at the first sign-in, so the address has been proved to be theirs.
        const { count } = await prisma.user.updateMany({ where: { email: who, emailVerified: true }, data: { role: "ADMIN" } });
        if (count === 0) throw new Error("No account has signed in with that email yet. Sign in once on the site, then run this again.");
    } else {
        throw new Error("Give a mobile number or an email: npm run make-admin -- 98XXXXXXXX");
    }
    console.log("Done. That account now sees the Admin page.");
});
