# FMC — F My Competitor (Web App)

Next.js 16 web app. Port of the Chrome extension.

## Architecture

- **Frontend:** Next.js App Router + TypeScript + Tailwind v4 (mostly plain CSS — ported from extension).
- **Auth + DB:** Supabase (`@supabase/ssr` for cookie-based auth).
- **Scraping:** Apify actors — `clockworks/tiktok-scraper`, `apify/instagram-scraper` — invoked from `/api/scrape`.
- **AI:** Gemini 2.5 Flash via `@google/generative-ai`. Users can override the server-configured key via Settings.
- **Cron:** `vercel.json` schedules `/api/cron/daily-scrape` at 9:00 UTC daily.

## Setup

### 1. Environment variables

Copy `.env.example` → `.env.local` and fill in:

- `NEXT_PUBLIC_SUPABASE_URL` — already set to the existing project
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — already set
- `SUPABASE_SERVICE_ROLE_KEY` — **REQUIRED**, get from Supabase dashboard → Project Settings → API → `service_role`
- `APIFY_TOKEN` — already set
- `GEMINI_API_KEY` — get at [aistudio.google.com/apikey](https://aistudio.google.com/apikey)
- `CRON_SECRET` — any random string (e.g. `openssl rand -hex 32`)

### 2. Supabase schema

Run `supabase/schema.sql` once in the Supabase SQL editor. It creates tables, RLS policies, and the auto-profile trigger.

### 3. Dev

```bash
npm run dev
```

Visit http://localhost:3000 → sign up → add a competitor → first scrape takes ~60-120s (Apify cold start).

### 4. Deploy to Vercel

```bash
vercel
```

Add all env vars in the Vercel dashboard. Vercel Cron picks up `vercel.json` automatically.

## Scraping cost

Each scrape = one Apify actor run. Rough costs on default pricing:
- TikTok (30 videos): ~$0.30
- Instagram (30 posts): ~$0.50

Daily cron × N competitors × 30 days = your monthly Apify bill. Factor this into pricing.

## Known gaps

- No payments/subscription flow yet — `tier` is a `profiles` column you set manually in Supabase.
- Post download buttons removed — not trivial in a web app (media URLs from Apify expire).
- No real-time progress bar during scrape — the request blocks up to 5 minutes.
