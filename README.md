# AstroApocalypse ✦

Real Vedic chart maths, unreal roasts. Free compatibility hook → ₹49 full "kalesh report" → shareable Story card.

| Part | Where it runs | Folder |
|---|---|---|
| Website + API (Next.js 16) | Vercel | `apps/web` |
| Astrology engine (FastAPI + Swiss Ephemeris) | Railway | `services/astro` |
| Database (Postgres) | Supabase (Mumbai) | `supabase/migrations` |
| Payments (UPI first) | Razorpay | `apps/web/src/app/api/checkout`, `/api/razorpay/webhook` |

## Deploy, in order (about 30 minutes)

**1. Supabase:** SQL Editor → paste `supabase/migrations/0001_init.sql` → Run.
Then Database → Extensions → enable `pg_cron`, and in the SQL Editor run:
`select cron.schedule('purge-birth-inputs', '0 3 * * *', 'select purge_birth_inputs()');`
Copy the **Transaction pooler** connection string (Project Settings → Database).

**2. Railway (astro engine):** New Project → Deploy from GitHub repo → this repo → Settings → Root Directory = `services/astro`.
It builds the Dockerfile, and the tests must pass for the build to succeed. Variables: `ASTRO_SERVICE_SECRET` = long random string.
Settings → Networking → Generate Domain. Check that `https://<domain>/health` returns `{"ok":true}`.

**3. Vercel (website):** Add New Project → this repo → Root Directory = `apps/web`.
Add every variable from `apps/web/.env.example` (Razorpay TEST keys for now, `MOCK_PAYMENTS=false`). Deploy.

**4. Razorpay:** Settings → Webhooks → Add: URL `https://<your-vercel-domain>/api/razorpay/webhook`,
events `payment.captured`, `order.paid`, `payment.failed`, `refund.processed`, and the secret = `RAZORPAY_WEBHOOK_SECRET`.
Test with UPI ID `success@razorpay` in test mode. When KYC is approved, swap to `rzp_live_` keys in Vercel and redeploy.

**5. Domain:** Vercel → Domains → add `astroapocalypse.com`, then set `NEXT_PUBLIC_SITE_URL` to it and redeploy.

## Run locally
See `CLAUDE.md`. With `MOCK_PAYMENTS=true` you get a "simulate payment" button, so the full flow works without Razorpay.

## Funnel queries (Supabase SQL)
```sql
select name, count(*), count(distinct anon_id) from events
where created_at > now() - interval '7 days' group by 1 order by 2 desc;
-- paid conversion
select round(100.0*count(*) filter (where paid)/count(*),1) as paid_pct from scans where created_at > now()-interval '7 days';
```

## Licence note
pyswisseph / Swiss Ephemeris is AGPL **or** commercial. Before charging real money with closed source,
buy the Swiss Ephemeris professional licence from Astrodienst, or open-source this repo.
All ephemeris code is in `services/astro/app/engine.py`, so it can be swapped.
