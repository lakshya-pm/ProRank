// Adds the first market. Safe to run more than once.
//   npm run seed              Crawford Market only
//   npm run seed -- --demo    also adds example shops, for showing the product
// Example shops are made up and marked as examples. They are listed only while DEMO_MODE=true.
import { prisma, run } from "./db.mjs";
import { DEMO_SHOPS } from "./demo-shops.mjs";

const CRAWFORD = {
    slug: "crawford-market",
    name: "Crawford Market",
    localName: "क्रॉफर्ड मार्केट",
    city: "Mumbai",
    state: "Maharashtra",
    description:
        "Officially Mahatma Jyotiba Phule Mandai. A short walk from CSMT station, with shops for dry fruits, fruit, spices, baking supplies, cosmetics, toys and gifts.",
};

run(async () => {
    const market = await prisma.market.upsert({ where: { slug: CRAWFORD.slug }, create: CRAWFORD, update: {} });
    console.log(`Market ready: ${market.name}`);
    if (!process.argv.includes("--demo")) return;

    // One account owns every example. It has no phone or email, so nobody can sign in to it.
    const owner = await prisma.user.upsert({ where: { phone: "example-shops" }, create: { phone: "example-shops", name: "Example shops" }, update: {} });
    const day = new Date(new Date().toISOString().slice(0, 10));
    for (const [i, { products, ...shop }] of DEMO_SHOPS.entries()) {
        const slug = shop.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
        const where = { marketId_slug: { marketId: market.id, slug } };
        if (await prisma.shop.findUnique({ where })) continue;
        const hours = Object.fromEntries(["mon", "tue", "wed", "thu", "fri", "sat"].map((d) => [d, ["10:30", "20:00"]]));
        await prisma.shop.create({
            data: {
                ...shop,
                slug,
                code: `examp${String(i + 100)}`,
                marketId: market.id,
                ownerId: owner.id,
                hours: { ...hours, sun: null },
                status: "LIVE",
                isExample: true,
                products: {
                    create: products.map(([name, price, unit], sort) => ({ name, price: price ? price * 100 : null, unit: unit || null, sort })),
                },
                events: {
                    create: Array.from({ length: 30 }, (_, n) => ({ type: "PAGE_VIEW", day: new Date(day - n * 86_400_000), count: 3 + ((n * 7 + i * 5) % 11) })),
                },
            },
        });
    }
    console.log(`${DEMO_SHOPS.length} example shops ready. They are listed only while DEMO_MODE=true.`);
});
