# AstroApocalypse: rules for Claude Code

Gamified, funny-but-correct astrology web app for Indian Gen Z. ₹49 per full compatibility report.
The PRD is the source of truth for scope (`docs/PRD.pdf`, written under the working name "Kindly Kundli").

## Layout
- `services/astro`: Python FastAPI + pyswisseph. ALL astrology maths lives here. Stateless. `pytest` must pass.
- `apps/web`: Next.js 16 (App Router, cacheComponents on), Tailwind v4, Postgres via `pg`. Read
  `apps/web/node_modules/next/dist/docs/` before using a Next API you're unsure about; params are Promises
  and dynamic data must render inside `<Suspense>`.
- `supabase/migrations`: SQL schema. New tables = new numbered migration file.

## Non-negotiable rules
1. The LLM never computes astrology. It only rewrites copy from computed facts (`lib/llm.ts`).
2. Never send any part of the score before payment (no digit, no digit count: `FreeResult.score` is `{ sealed: true }`).
3. Price is set server-side (`PRICE_PAISE`). Never trust amounts from the client.
4. Payment unlock must be idempotent (`markPaid`) and verified by HMAC (client verify + webhook).
5. No fake urgency, fake counters or fake reviews (India's 2023 dark-pattern guidelines). Social proof = real DB counts only.
6. Roasts: no caste, religion, body, appearance or slur jokes. Varna koota labels are never displayed.
7. Every result screen shows "For entertainment only". No health/money/marriage-outcome claims.
8. Birth inputs auto-purge after 30 days (`purge_birth_inputs()`); nicknames only.
9. Smallest correct change. Don't refactor unrelated code.

## Run locally
```
# terminal 1
cd services/astro && pip install -r requirements.txt && uvicorn app.main:app --port 8000
# terminal 2 (needs a Postgres: Supabase local, Docker, or your Supabase dev project)
cd apps/web && cp .env.example .env.local && pnpm i && pnpm dev   # MOCK_PAYMENTS=true for local
```
Tests: `cd services/astro && pytest -q` · Types: `cd apps/web && npx tsc --noEmit` · Build: `pnpm build`

## Next up (PRD v1.1, in this order)
1. Referral credits (₹10 off / ₹10 credit, caps + holds per PRD 5.11)
2. Rashi Roast pack (₹29) + roast-a-friend link loop
3. Kalesh Decoder (₹29) using `/transits`, with abuse/self-harm detection → helplines, no jokes
4. Daily Kalesh forecast + Graha Streak + Karma Coins
5. Validate Guna Milan against a reference tool for 50 profiles (PRD 5.1 acceptance) and record them in `tests/fixtures`
