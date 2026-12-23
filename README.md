# ProRank

**Every shop in India's big markets, findable by what it sells.**

A buyer searches a market for "almonds" or "school bags" and sees the shops that have them. The shopkeeper gets a page, WhatsApp enquiries, a Google review poster for the counter, and posts and review replies written for them. The first market is Crawford Market, Mumbai.

<p align="center">
  <img src="docs/market.png" alt="Crawford Market with example shops" width="72%" />
  <img src="docs/shop.png" alt="A shop page on a phone" width="22%" />
</p>

*The shops in these pictures are made-up examples.*

## What it does

**For buyers**
- Search one market by product, category or wholesale
- Shop pages with prices, opening hours, WhatsApp, call and directions
- Ask a shop for a larger quantity, without an account

**For shopkeepers**
- Sign in with a code by SMS or email, and add a shop in about five minutes
- Paste a price list from WhatsApp, and every line becomes a product
- A printable QR poster. Every customer sees the same Google review button and the same private message form, as [Google's review policy](https://support.google.com/contributionpolicy/answer/7400114) asks
- Autopilot: a weekly post, and a reply to each Google review. Replies to unhappy customers always wait for the owner
- A comparison with nearby shops using live Google Maps ratings
- An assistant, in the dashboard and on WhatsApp
- Numbers that count real visits, with the owner's own visits left out

**For the people running a market**
- Add a shop while standing in it, check new shops, mark the ones visited
- Record cash and UPI payments
- Partners who look after shops in their own market

AI text that contains a price or number the shopkeeper did not give is thrown away, and the coins for it are returned.

## Built with

Next.js 16, React 19, TypeScript, Tailwind CSS 4, Prisma 7 and PostgreSQL. Groq writes text, Gemini makes pictures, Razorpay takes payments.

```
src/app          pages, and the API under src/app/api
src/lib          what the app does: billing, growth plan, autopilot, Google, Meta, WhatsApp
src/lib/http.ts  every API route goes through here: who may call it, and what it accepts
prisma           database schema and migrations
tests/unit       rules that need no database
tests/app        the built app, a real database, and stand-ins for outside services
```

Prices and plan limits are all in [`src/lib/plans.ts`](src/lib/plans.ts).

## Run it on your computer

You need Node 22 and PostgreSQL.

```bash
npm install
cp .env.example .env        # fill in DATABASE_URL
npm run migrate
npm run seed:demo           # Crawford Market with example shops
DEMO_MODE=true npm run dev
```

Open http://localhost:3000. Without an SMS or email service, sign-in codes are printed in the terminal. To see the admin page, run `npm run make-admin -- <your mobile number>`.

## Tests

```bash
npm test                    # quick rules
npm run build && TEST_DATABASE_URL=postgresql://localhost:5432/prorank_test npm run test:app
```

The second command empties the database it is given, so its name has to end in `_test`. No outside service is called.

## Put it online

1. Set the values from [`.env.example`](.env.example) on your host. Parts without keys stay off and say so.
2. Prepare the database, after taking a backup:
   - New database: `npm run migrate`
   - Database from the first version of ProRank: `npx prisma migrate resolve --applied 20260410000000_init`, then `npm run migrate`
3. `npm run seed` adds Crawford Market, and `npm run make-admin -- <mobile number>` makes you the admin.
4. The daily job is `GET /api/cron/daily` with the header `Authorization: Bearer <CRON_SECRET>`. On Vercel, `vercel.json` already runs it each morning.

| Service | What to set there |
| --- | --- |
| Razorpay | Automatic capture on. A webhook to `/api/payments/webhook` for `payment.captured` and `order.paid` |
| Google Cloud | Redirect address `/api/auth/google/callback`. Reviews and posts need [approval for the Business Profile API](https://developers.google.com/my-business/content/prereqs) |
| Meta | Redirect address `/api/auth/facebook/callback`. WhatsApp webhook `/api/whatsapp/webhook` |

## License

Proprietary — © 2026 ProRank.in. All rights reserved.
