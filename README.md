# ProRank

**Helps a local business rank higher on Google Maps.**

ProRank checks where a business really shows up when people nearby search for what it sells. Then it helps with the work that counts: reviews, the Google profile, regular posts, and quick answers on WhatsApp. Each week it checks again and shows what changed.

[![ProRank demo: a free ranking check, the weekly rank map, a review reply, and the WhatsApp assistant](docs/demo.gif)](docs/demo.mp4)

*[Watch the full video](docs/demo.mp4) (52 seconds). The clinic is made up, and Google, WhatsApp and the AI are simulated.*

## What it does

**Ranking**
- A map of 25 places around the business, with its real position on Google Maps at each one
- The businesses that show up above it, with their ratings and review counts
- A profile audit, and a short list of what to do next
- A free check on the home page, before anyone signs up

**Reviews**
- A QR poster and link for the counter. Every customer sees the same Google review button and the same private note form, as [Google's review policy](https://support.google.com/contributionpolicy/answer/7400114) asks
- A reply written for each Google review. Replies to unhappy customers always wait for the owner

**WhatsApp assistant**
- Answers the business's customers day and night, using only the catalogue, hours and notes the owner gave it
- Hands the chat to the owner when somebody is ready to buy, is unhappy, or asks something it doesn't know

**Posts and results**
- Posts for Google, Facebook and Instagram, written and published on a schedule the owner picks
- Calls, direction requests and website clicks as Google counts them, and a weekly report by email

**For whoever runs ProRank**
- Add a business while standing in it, look after several locations, and record cash and UPI payments
- Plans in rupees and dollars, all in [`src/lib/plans.ts`](src/lib/plans.ts)

<p align="center">
  <img src="docs/phone-home.png" alt="The owner's home page on a phone" width="30%" />
  &nbsp;&nbsp;
  <img src="docs/phone-whatsapp.png" alt="A WhatsApp chat that the assistant handed to the owner" width="30%" />
</p>

Nobody can promise a position: [Google says](https://support.google.com/business/answer/7091) it can't be bought or requested. ProRank shows measured positions, or says that it has none yet. AI text that contains a price or number the owner did not give is thrown away, and the coins for it are returned.

## How it works

```mermaid
flowchart LR
    Owner[Owner] --> App[ProRank]
    Customer[Customer on WhatsApp] <--> App
    App -->|searches from 25 places| Maps[Google Maps results]
    App <-->|reviews, posts, profile| Google[Google Business Profile]
    App -->|posts| Meta[Facebook and Instagram]
    App --> AI[AI model] --> Check{A number the owner<br/>did not give?}
    Check -->|no| Use[Posted, sent, or shown to the owner]
    Check -->|yes| Drop[Thrown away]
    Daily[Daily job] --> App
```

Each text the AI writes for the public goes through that check in the code first. A daily job runs the weekly maps, the autopilot posts and the email report.

## State of the project

The app is complete and covered by 99 tests, which run on every push. The tests use stand-ins for the outside services, so it still has to be tried with real Google, WhatsApp, payment and AI accounts. It has no customers yet.

## Built with

Next.js 16, React 19, TypeScript, Tailwind CSS 4, Prisma 7 and PostgreSQL.

```
src/app          pages, and the API under src/app/api
src/lib          what the app does: ranking, audit, growth plan, WhatsApp assistant, billing
src/lib/http.ts  every API route goes through here: who may call it, and what it accepts
prisma           database schema and migrations
tests/unit       rules that need no database
tests/app        the built app, a real database, and stand-ins for outside services
```

## Run it on your computer

You need Node 22 and PostgreSQL.

```bash
npm install
cp .env.example .env        # fill in the "Needed" part
npm run migrate
npm run seed:demo -- 9800000001    # a made-up clinic, owned by this mobile number
npm run dev
```

Open http://localhost:3000 and sign in with that number. Without an SMS or email service, sign-in codes are printed in the terminal.

## Tests

```bash
npm test                    # quick rules
npm run build && TEST_DATABASE_URL=postgresql://localhost:5432/prorank_test npm run test:app
```

The second command empties the database it is given, so its name has to end in `_test`. No outside service is called.

## Put it online

1. Set the values from [`.env.example`](.env.example) on your host. Parts without keys stay off and say so in the app.
2. Prepare the database, after taking a backup:
   - New database: `npm run migrate`
   - Database from the first version of ProRank: `npx prisma migrate resolve --applied 20260410000000_init`, then `npm run migrate`
3. Sign in once, then run `npm run make-admin -- <your mobile number>`.
4. The daily job is `GET /api/cron/daily` with the header `Authorization: Bearer <CRON_SECRET>`. On Vercel, `vercel.json` already runs it each morning.

| Part | Service | What to set there |
| --- | --- | --- |
| Rank maps and the free check | [DataForSEO](https://dataforseo.com/pricing/google-serp/google-maps-serp-api) | API login and password. Each map is 25 paid searches |
| Writing and the assistant | Groq | An API key |
| Pictures for posts | Gemini | An API key |
| Google reviews, profile, posts and results | Google Cloud | Redirect address `/api/auth/google/callback`, and [approval for the Business Profile API](https://developers.google.com/my-business/content/prereqs) |
| Facebook, Instagram and WhatsApp | Meta | Redirect address `/api/auth/facebook/callback`. WhatsApp webhook `/api/whatsapp/webhook` |
| Online payments | Razorpay | Automatic capture on. A webhook to `/api/payments/webhook` for `payment.captured` and `order.paid` |
| Sign-in codes | Fast2SMS or an email account | At least one of the two |

## License

Proprietary — © 2026 ProRank.in. All rights reserved.
