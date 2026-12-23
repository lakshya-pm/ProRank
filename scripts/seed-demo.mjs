// Adds one made-up business with two months of history, to look around or to show the product.
//   npm run seed:demo -- 9800000001
// It belongs to that mobile number and is marked as an example everywhere. Safe to run more than once.
import { prisma, mobile, run } from "./db.mjs";

const DAY = 86_400_000;
const ago = (days) => new Date(Date.now() - days * DAY);

/** Position at 25 places, starting low and slowly getting better, with the bumps real rankings have. */
function cells(week, offset) {
    return Array.from({ length: 25 }, (_, i) => {
        const [y, x] = [Math.floor(i / 5) - 2, (i % 5) - 2];
        const distance = Math.hypot(x * 1.1, y);
        const wobble = ((i * 7 + week * 5) % 5) - 2;
        const position = Math.round(1 + offset + distance * 3 - week * 1.05 + wobble * 0.8 + (x > 0 ? 1.5 : 0));
        return position > 20 ? null : Math.max(1, position);
    });
}

const RIVALS = [
    ["Example Smile Studio", 4.7, 212, "Dental clinic"],
    ["Example Family Dental", 4.5, 148, "Dentist"],
    ["Example Tooth Care", 4.4, 131, "Dentist"],
    ["Example Ortho Centre", 4.8, 96, "Orthodontist"],
    ["Example Dental Point", 4.1, 64, "Dentist"],
];

function scan(term, week, offset) {
    const c = cells(week, offset);
    const average = c.reduce((sum, p) => sum + (p ?? 21), 0) / 25;
    return {
        term,
        size: 5,
        radius: 1000,
        cells: c,
        found: c.filter(Boolean).length,
        top3: c.filter((p) => p && p <= 3).length,
        average: Math.round(average * 10) / 10,
        rating: 4.6,
        reviews: 58 + week * 3,
        rivals: RIVALS.map(([name, rating, reviews, category], i) => ({
            placeId: `example-rival-${i}`,
            name,
            rating,
            reviews,
            category,
            above: Math.max(0, 14 - i * 2 - week),
            seen: 25 - i,
            average: [2.8, 4.4, 6.1, 7.3, 9.8][i],
        })),
        createdAt: ago((7 - week) * 7),
    };
}

const PRODUCTS = [
    ["Check-up and X-ray", 500, "visit"],
    ["Teeth cleaning", 1200, "visit"],
    ["Tooth-coloured filling", 1500, "tooth"],
    ["Root canal", 5500, "tooth"],
    ["Ceramic crown", 8000, "tooth"],
    ["Clear aligners", null, null],
];

const CHATS = [
    {
        customer: "910000000001",
        name: "Example customer 1",
        hours: 1,
        needsOwner: true,
        reason: "Wants to book an appointment for tomorrow",
        isLead: true,
        lines: [
            ["CUSTOMER", "Hi, root canal ka kitna lagega?"],
            ["AI", "Root canal ₹5,500 per tooth hai. Pehle check-up aur X-ray hota hai, ₹500. Aap kab aana chahenge?"],
            ["CUSTOMER", "Kal shaam ko aa sakta hoon"],
            ["AI", "Bilkul. Clinic aapko yahin time confirm karega."],
        ],
    },
    {
        customer: "910000000002",
        name: "Example customer 2",
        hours: 20,
        lines: [
            ["CUSTOMER", "Are you open on Sunday?"],
            ["AI", "We are closed on Sunday. From Monday to Saturday we are open from 10 am to 8 pm."],
        ],
    },
];

const REVIEWS = [
    ["Example reviewer 1", 5, "Painless root canal and everything was explained first.", null, 2],
    ["Example reviewer 2", 3, "Good treatment but I waited 40 minutes past my time.", "Thank you for telling us. You should not have waited that long, and we are sorry. Please call the clinic so we can give you the first slot next time.", 3],
    ["Example reviewer 3", 5, "Very clean clinic.", null, 9],
];

run(async () => {
    const phone = mobile(process.argv[2]);
    if (!phone) throw new Error("Give the mobile number that should own the example: npm run seed:demo -- 9800000001");
    const user = await prisma.user.upsert({ where: { phone }, create: { phone, coinBalance: 100 }, update: {} });
    if (await prisma.shop.findFirst({ where: { ownerId: user.id, isExample: true } })) return console.log("The example is already there.");

    const plan = { planId: "full", cycle: "MONTHLY", status: "ACTIVE", startDate: new Date(), endDate: ago(-30) };
    await prisma.subscription.upsert({ where: { userId: user.id }, create: { userId: user.id, ...plan }, update: {} });
    const platform = await prisma.platform.create({
        data: {
            userId: user.id,
            type: "GOOGLE",
            extAccountId: `example-${user.id}`,
            accountName: "Example, not a real account",
            accessToken: "",
            locations: { create: { externalId: `example-${user.id}`, name: "Example Dental Clinic", address: "Andheri West, Mumbai" } },
        },
        include: { locations: true },
    });
    const locationId = platform.locations[0].id;
    await prisma.review.createMany({
        data: REVIEWS.map(([reviewer, rating, content, replyDraft, days], i) => ({
            externalId: `example-${user.id}-${i}`,
            locationId,
            reviewer,
            rating,
            content,
            replyDraft,
            reply: i === 2 ? "Thank you! We are glad you noticed." : null,
            repliedAt: i === 2 ? ago(8) : null,
            reviewDate: ago(days),
        })),
    });
    const week = Object.fromEntries(["mon", "tue", "wed", "thu", "fri", "sat"].map((d) => [d, ["10:00", "20:00"]]));
    await prisma.shop.create({
        data: {
            code: `x${user.id.slice(-7)}`,
            ownerId: user.id,
            locationId,
            isExample: true,
            name: "Example Dental Clinic",
            category: "Dentist",
            description: "A family dental clinic in Andheri West for check-ups, fillings, root canals and braces.",
            address: "Andheri West, Mumbai",
            city: "Mumbai",
            hours: { ...week, sun: null },
            googlePlaceId: "example-place",
            lat: 19.1364,
            lng: 72.8296,
            listing: {
                placeId: "example-place",
                name: "Example Dental Clinic",
                address: "Andheri West, Mumbai",
                lat: 19.1364,
                lng: 72.8296,
                category: "Dentist",
                categories: ["Dentist"],
                rating: 4.6,
                reviews: 79,
                phone: "+910000000000",
                website: null,
                photos: 7,
                hasHours: true,
                claimed: true,
            },
            listingAt: new Date(),
            waPhoneId: `example-${user.id}`,
            agentOn: true,
            agentNotes: "Parking is behind the building.\nWe take UPI, cards and cash.\nChildren are welcome.",
            products: { create: PRODUCTS.map(([name, price, unit], sort) => ({ name, price: price && price * 100, unit, sort })) },
            terms: { create: [{ text: "dentist near me", createdAt: ago(50) }, { text: "root canal andheri", createdAt: ago(49) }] },
            scans: { create: Array.from({ length: 8 }, (_, w) => [scan("dentist near me", w, 4), scan("root canal andheri", w, 6)]).flat() },
            events: { create: Array.from({ length: 50 }, (_, n) => ({ type: n % 2 ? "REVIEW_TAP" : "QR_SCAN", day: new Date(ago(n).toISOString().slice(0, 10)), count: 2 + ((n * 7) % 5) })) },
            conversations: {
                create: CHATS.map(({ hours, lines, ...chat }) => ({
                    ...chat,
                    customerAt: ago(hours / 24),
                    lines: { create: lines.map(([from, text], i) => ({ from, text, createdAt: new Date(Date.now() - hours * 3_600_000 - (lines.length - i) * 60_000) })) },
                })),
            },
            posts: {
                create: [
                    { caption: "Teeth cleaning takes about 30 minutes and costs ₹1,200. If your gums bleed when you brush, come in for a check-up first.", hashtags: ["AndheriWest", "Dentist"], platforms: [], mode: "AUTO", status: "DRAFT", userId: user.id },
                ],
            },
        },
    });
    console.log(`The example business is ready. Sign in with ${phone} to see it.`);
});
