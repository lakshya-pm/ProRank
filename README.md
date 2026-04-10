<p align="center">
  <img src="public/og-image.png" alt="ProRank Banner" width="600" />
</p>

<h1 align="center">ProRank.in</h1>
<p align="center">
  <strong>AI-Powered Autonomous Local SEO & Social Media Management for Small Businesses</strong>
</p>

<p align="center">
  <a href="https://www.prorank.in">Live Site</a> •
  <a href="#features">Features</a> •
  <a href="#tech-stack">Tech Stack</a> •
  <a href="#architecture">Architecture</a> •
  <a href="#getting-started">Getting Started</a> •
  <a href="#api-reference">API Reference</a>
</p>

---

## What is ProRank?

ProRank is a **fully autonomous AI marketing platform** built for small businesses in India. Connect your Google Business Profile, Facebook Page, and Instagram — and ProRank's AI agent takes over: auditing your online presence, generating SEO-optimized posts with AI images, auto-replying to Google reviews, tracking competitors, managing keywords, and collecting customer reviews via Magic QR codes.

**One dashboard. Three platforms. Zero effort.**

The core innovation is the **AI Growth Engine** — an autonomous agent loop that generates a personalized growth roadmap, then executes every task automatically (AI-generated content, image creation, cross-platform publishing, review management) while you focus on running your business.

---

## Features

### 🤖 AI Growth Engine (Autonomous Agent)
- **Auto-generated Growth Roadmap** — 4-phase plan tailored to your business category, city, and current GMB health
- **Autonomous Task Execution** — The agent runs through each roadmap task: audits, posts, reviews, competitor analysis
- **Task Persistence & Retry** — Failed tasks are tracked via `TaskRun` records with automatic retry (up to 3 attempts)
- **Smart Model Routing** — Heavy tasks (audits, competitor analysis) use `llama-3.3-70b-versatile`, simple content uses `llama-3.1-8b-instant`

### 📝 AI Post Generation & Publishing
- **AI Caption Generation** — Industry-aware, SEO-optimized captions with hashtags and CTAs
- **AI Image Generation** — Creates branded social media graphics via Gemini with Cloudinary fallback
- **Cross-Platform Publishing** — One click publishes to Google Business Profile, Facebook, and Instagram simultaneously
- **Scheduled Posts** — Queue posts for optimal publishing times
- **Bulk Generation** — Generate 3+ posts in a single agent run

### ⭐ Review Management
- **Google Review Sync** — Automatic daily sync of all Google reviews via Vercel Cron
- **AI Auto-Reply** — Generates personalized, tone-appropriate replies (empathetic for low ratings, grateful for high)
- **One-Click Publish** — Replies are pushed directly back to Google Business Profile

### 📊 GMB Health Audit
- **100-Point Scoring System** — Audits profile basics, services, content quality, reviews, and activity
- **Actionable Recommendations** — Prioritized fixes with specific stats for your business category
- **Historical Tracking** — Health reports stored over time to track improvement

### 🏆 Competitor Analysis
- **AI Competitive Intelligence** — Hyper-local analysis specific to your city and business category
- **Keyword Discovery** — Long-tail local SEO keywords people in your area actually search for
- **Content Strategy** — Specific content ideas with angles, hooks, and formats

### 🔲 Magic QR Code
- **Smart Review Funneling** — Customers scan → rate experience → happy customers go to Google Reviews, unhappy ones go to private feedback
- **Custom Branding** — QR codes with your business colors
- **Analytics** — Track scans, ratings, and conversion rates

### 💬 WhatsApp Integration
- **OTP Authentication** — Login via WhatsApp OTP
- **WhatsApp AI Agent** — Conversational AI assistant accessible via WhatsApp Business Cloud API
- **Business Notifications** — Review alerts and post confirmations via WhatsApp

### 🏢 Franchise Module
- **Multi-Client Management** — Franchise owners manage multiple business locations
- **Coin Transfer** — Transfer AI credits between franchise accounts
- **Application Pipeline** — New franchisee application and approval workflow

### 💰 Wallet & Subscription
- **Coin-Based Economy** — AI actions consume coins (posts, audits, replies)
- **UPI Payments** — Native Indian payment support
- **Subscription Management** — Plan-based access control

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Framework** | Next.js 16 (App Router), React 19, TypeScript |
| **Styling** | Tailwind CSS 4 — dark glassmorphism UI with custom design tokens |
| **Database** | PostgreSQL via Prisma ORM 7 (hosted on Supabase/AWS) |
| **AI — Text** | Groq SDK → `llama-3.3-70b-versatile` (complex) / `llama-3.1-8b-instant` (simple) |
| **AI — Images** | Google Gemini `gemini-2.0-flash-exp` with Cloudinary SVG→PNG fallback |
| **Media CDN** | Cloudinary (upload, transform, serve) |
| **Auth** | JWT (jose) + WhatsApp OTP + Email OTP + Firebase (Google Sign-In) |
| **Google APIs** | Business Profile API, Business Information API, Account Management API |
| **Meta APIs** | Graph API v18.0 (Facebook Pages + Instagram Business) |
| **WhatsApp** | WhatsApp Business Cloud API |
| **Email** | Nodemailer + Zoho SMTP |
| **SMS** | Fast2SMS |
| **Payments** | Razorpay + UPI |
| **Charts** | Recharts |
| **Deploy** | Vercel (Edge + Serverless) + Vercel Cron |
| **QR** | `qrcode` library |

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        PRORANK ARCHITECTURE                     │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐      │
│  │   Landing     │    │   Dashboard   │    │   Franchise   │      │
│  │   Page        │    │   (14 pages)  │    │   Portal      │      │
│  └──────┬───────┘    └──────┬───────┘    └──────┬───────┘      │
│         │                   │                   │               │
│  ───────┴───────────────────┴───────────────────┴───────────    │
│                        Next.js App Router                       │
│  ──────────────────────────────────────────────────────────     │
│         │                                                       │
│  ┌──────┴──────────────────────────────────────────────┐       │
│  │                   API Routes (35+)                   │       │
│  │  auth/ • posts/ • reviews/ • growth-roadmap/         │       │
│  │  agent-executor/ • competitors/ • magic-qr/          │       │
│  │  platforms/ • keywords/ • wallet/ • whatsapp/        │       │
│  └──────┬──────────────────────────────────────────────┘       │
│         │                                                       │
│  ┌──────┴──────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐   │
│  │  Groq SDK   │  │ Gemini   │  │ Google   │  │  Meta    │   │
│  │  (LLaMA)    │  │ (Images) │  │ GBP API  │  │ Graph API│   │
│  └─────────────┘  └──────────┘  └──────────┘  └──────────┘   │
│         │                                                       │
│  ┌──────┴──────────────────────────────────────────────┐       │
│  │              Prisma ORM + PostgreSQL                  │       │
│  │  User • Platform • Location • Post • Review          │       │
│  │  GrowthRoadmap • HealthReport • MagicQr • TaskRun    │       │
│  │  AgentLog • Keyword • Wallet • Subscription          │       │
│  └──────────────────────────────────────────────────────┘       │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Core Libraries (`src/lib/`)

| File | Purpose |
|------|---------|
| `gemini.ts` | AI engine — Groq text generation + Gemini image generation + Cloudinary upload |
| `platforms.ts` | Google/Facebook/Instagram API integration with URL validation & container polling |
| `rate-limiter.ts` | GBP API token bucket rate limiter (8 req/min/location) |
| `auth.ts` | JWT session management (create, verify, refresh) |
| `whatsapp.ts` | WhatsApp Business Cloud API (send messages, OTP) |
| `whatsapp-agent.ts` | Conversational WhatsApp AI agent |
| `prisma.ts` | Prisma client singleton |
| `email.ts` | Nodemailer SMTP integration |
| `sms.ts` | Fast2SMS OTP delivery |

### Dashboard Pages (`src/app/dashboard/`)

| Page | Description |
|------|-------------|
| `/dashboard` | Main dashboard with stats overview |
| `/dashboard/growth` | AI Growth Engine — roadmap + agent execution |
| `/dashboard/posts` | Post management — create, edit, schedule, publish |
| `/dashboard/reviews` | Review inbox with AI auto-reply |
| `/dashboard/gmb-health` | Health audit reports and scores |
| `/dashboard/competitors` | Competitor analysis with keyword insights |
| `/dashboard/keywords` | SEO keyword tracking and optimization |
| `/dashboard/magic-qr` | QR code management for review collection |
| `/dashboard/locations` | Google Business Profile locations |
| `/dashboard/analytics` | Performance analytics and charts |
| `/dashboard/assets` | Media asset library |
| `/dashboard/wallet` | Coin balance and purchase history |
| `/dashboard/settings` | Account and platform connection settings |
| `/dashboard/clients` | Franchise client management |

---

## Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL database (or Supabase account)
- API keys for: Groq, Google AI (Gemini), Cloudinary, Google OAuth, Meta (Facebook/Instagram)

### 1. Clone & Install

```bash
git clone https://github.com/lakshya-pm/ProRank.git
cd ProRank
npm install
```

### 2. Environment Variables

Create a `.env` file in the root directory:

```env
# Database
DATABASE_URL="postgresql://..."

# AI — Groq (primary text generation)
GROQ_API_KEY="gsk_..."

# AI — Google Gemini (image generation only)
GEMINI_API_KEY="AIza..."

# Auth
JWT_SECRET="your-jwt-secret"

# Google Business Profile OAuth
GOOGLE_CLIENT_ID="...apps.googleusercontent.com"
GOOGLE_CLIENT_SECRET="GOCSPX-..."

# Meta (Facebook/Instagram)
META_APP_ID="..."
META_APP_SECRET="..."

# Cloudinary
CLOUDINARY_CLOUD_NAME="..."
CLOUDINARY_API_KEY="..."
CLOUDINARY_API_SECRET="..."

# WhatsApp Cloud API
WHATSAPP_PHONE_NUMBER_ID="..."
WHATSAPP_ACCESS_TOKEN="..."
WHATSAPP_BUSINESS_ACCOUNT_ID="..."
WHATSAPP_VERIFY_TOKEN="..."

# Email (SMTP)
SMTP_USER="..."
SMTP_PASS="..."

# SMS OTP
FAST2SMS_API_KEY="..."

# App
NEXT_PUBLIC_APP_URL="http://localhost:3000"
NEXT_PUBLIC_APP_NAME="ProRank"
NEXT_PUBLIC_DOMAIN="prorank.in"

# NemoClaw / Ollama Fallback (optional)
NEMOCLAW_BASE_URL=
NEMOCLAW_MODEL=qwen2.5-coder:3b
NEMOCLAW_ENABLED=false

# Cron Secret
CRON_SECRET="your-cron-secret"
```

### 3. Database Setup

```bash
npx prisma generate
npx prisma db push
```

### 4. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### 5. Deploy to Vercel

```bash
vercel --prod
```

Or connect the GitHub repo to Vercel for automatic deployments on push.

---

## API Reference

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/auth/send-otp` | Send WhatsApp OTP |
| `POST` | `/api/auth/verify-otp` | Verify OTP and create session |
| `POST` | `/api/auth/send-email-otp` | Send email OTP |
| `POST` | `/api/auth/firebase-login` | Firebase Google Sign-In |
| `GET` | `/api/auth/me` | Get current user session |
| `POST` | `/api/auth/logout` | Clear session |

### Google OAuth
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/auth/google` | Initiate Google OAuth flow |
| `GET` | `/api/auth/google/callback` | Handle OAuth callback, store tokens & locations |

### Meta OAuth
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/auth/facebook` | Initiate Meta OAuth flow |
| `GET` | `/api/auth/facebook/callback` | Handle callback, store FB/IG tokens |

### AI Agent
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/agent-executor` | Execute roadmap tasks autonomously |
| `GET` | `/api/agent-executor` | Fetch agent execution logs |
| `POST` | `/api/retry-tasks` | Retry failed tasks (cron-compatible) |
| `GET` | `/api/retry-tasks` | Get task run statuses |

### Growth Roadmap
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/growth-roadmap/generate` | Generate AI growth roadmap |
| `GET` | `/api/growth-roadmap` | Fetch current roadmap |
| `PATCH` | `/api/growth-roadmap` | Toggle task completion |

### Posts
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/posts` | List user's posts |
| `POST` | `/api/posts/create` | Create and publish a post |
| `POST` | `/api/posts/generate` | Generate AI caption |
| `POST` | `/api/posts/generate-image` | Generate AI post image |
| `POST` | `/api/posts/bulk-generate` | Generate multiple posts |
| `POST` | `/api/posts/publish-scheduled` | Publish scheduled posts |

### Reviews
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/reviews` | List reviews across platforms |
| `POST` | `/api/reviews/sync` | Sync reviews from Google (cron) |
| `POST` | `/api/reviews/generate-reply` | Generate AI reply |
| `POST` | `/api/reviews/auto-reply` | Auto-reply to all unreplied reviews |

### Analytics & Tools
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/gmb-health/audit` | Run GMB health audit |
| `POST` | `/api/competitors/analyze` | Run competitor analysis |
| `GET/POST` | `/api/keywords` | Manage SEO keywords |
| `POST` | `/api/magic-qr/create` | Create Magic QR code |
| `GET` | `/api/dashboard/stats` | Dashboard statistics |

---

## Database Schema (Key Models)

```
User ─┬── Platform ─── Location ─── Review
      │                     └── HealthReport
      │                     └── MagicQr
      ├── Post
      ├── GrowthRoadmap
      ├── AgentLog
      ├── TaskRun
      ├── Keyword
      ├── Wallet ─── Transaction
      └── Subscription
```

See [`prisma/schema.prisma`](prisma/schema.prisma) for the complete schema with 20+ models.

---

## Deployment

ProRank is deployed on **Vercel** with a **Supabase** PostgreSQL database hosted on AWS (ap-south-1).

### Vercel Cron Jobs
- `GET /api/reviews/sync` — Runs daily at 6:00 AM UTC to sync Google reviews

### Required Vercel Environment Variables
All variables from the `.env` template above must be set in Vercel → Settings → Environment Variables.

---

## Project Structure

```
ProRank/
├── prisma/
│   ├── schema.prisma          # Database schema (20+ models)
│   ├── seed.ts                # Database seeder
│   └── migrations/            # SQL migrations
├── public/
│   └── og-image.png           # Open Graph image
├── src/
│   ├── app/
│   │   ├── page.tsx           # Landing page
│   │   ├── login/             # Authentication
│   │   ├── pricing/           # Pricing page
│   │   ├── franchise/         # Franchise portal
│   │   ├── dashboard/         # 14 dashboard pages
│   │   ├── api/               # 35+ API routes
│   │   ├── robots.ts          # SEO robots.txt
│   │   ├── sitemap.ts         # SEO sitemap.xml
│   │   └── layout.tsx         # Root layout + metadata
│   ├── components/
│   │   └── PlatformLogos.tsx  # Platform icon components
│   ├── lib/
│   │   ├── gemini.ts          # AI engine (Groq + Gemini)
│   │   ├── platforms.ts       # Google/FB/IG API layer
│   │   ├── rate-limiter.ts    # GBP rate limiter
│   │   ├── auth.ts            # JWT auth
│   │   ├── prisma.ts          # DB client
│   │   ├── whatsapp.ts        # WhatsApp API
│   │   ├── whatsapp-agent.ts  # WhatsApp AI agent
│   │   ├── email.ts           # SMTP
│   │   ├── sms.ts             # SMS OTP
│   │   └── utils.ts           # Utilities
│   └── middleware.ts          # Auth middleware
├── vercel.json                # Cron jobs config
├── package.json
└── tsconfig.json
```

---

## License

Proprietary — © 2026 ProRank.in / Limbu AI. All rights reserved.

---

<p align="center">
  <strong>Rank Higher. Do Nothing.</strong>
  <br/>
  <a href="https://www.prorank.in">prorank.in</a>
</p>
