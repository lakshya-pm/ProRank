# ProRank

**Helps a local business rank higher on Google Maps.**

[![ProRank demo: a free ranking check, the weekly rank map, a review reply, and the WhatsApp assistant](docs/demo.gif)](docs/demo.mp4)

*[Watch the full video](docs/demo.mp4) (52 seconds). It shows the new version. The clinic is made up, and Google, WhatsApp and the AI are simulated.*

> **Two versions.** The video and this page describe the new version, on the [`market-launch`](https://github.com/lakshya-pm/ProRank/tree/market-launch) branch. The code on `main` is still the first version from April 2026, and the new one will replace it. To run ProRank, use `market-launch`.

## What the new version does

- **Rank maps.** A business sees its position on Google Maps from 25 places around it, who shows up above it, and how that changes each week. A free check on the home page works before anyone signs up.
- **Reviews.** A QR poster that treats every customer the same, and a reply drafted for each Google review.
- **WhatsApp assistant.** Answers the business's customers from its own prices, hours and notes, in Hindi and English. Serious buyers and unhappy customers go to the owner.
- **Posts and profile.** Posts for Google, Facebook and Instagram, a check of the Google listing, and a short list of what to do next.
- **Results.** Calls, direction requests and website clicks as Google counts them, with a weekly report by email.

Nobody can promise a position: [Google says](https://support.google.com/business/answer/7091) it can't be bought or requested. ProRank shows measured positions, and AI text with a price or number the owner did not give is thrown away.

## State of the project

The new version is complete and covered by 99 tests, which run on every push. The tests use stand-ins for the outside services, so it still has to be tried with real Google, WhatsApp, payment and AI accounts. It has no customers yet.

## Run it

You need Node 22 and PostgreSQL.

```bash
git clone -b market-launch https://github.com/lakshya-pm/ProRank.git
cd ProRank
npm install
cp .env.example .env        # fill in the "Needed" part
npm run migrate
npm run seed:demo -- 9800000001    # a made-up clinic, owned by this mobile number
npm run dev
```

Open http://localhost:3000 and sign in with that number. Sign-in codes are printed in the terminal. The [full guide](https://github.com/lakshya-pm/ProRank/blob/market-launch/README.md) covers the design, the tests, the keys each part needs, and going online.

## Built with

Next.js 16, React 19, TypeScript, Tailwind CSS 4, Prisma 7 and PostgreSQL. Rank data comes from DataForSEO, writing from Groq, and payments go through Razorpay.

## License

Proprietary — © 2026 ProRank.in. All rights reserved.
