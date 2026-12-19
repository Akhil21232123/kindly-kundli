# AstroApocalypse: rules for Claude Code

Gamified, funny-but-correct astrology web app for Indian Gen Z. ₹49 per full compatibility report.
The PRD is the source of truth for scope (`docs/PRD.pdf`, written under the working name "Kindly Kundli").

v4 design ("Cinematic cosmic", the real sky rewound to your birth night): `docs/design-v4.md` is the build contract.

## Layout
- `services/astro`: Python FastAPI + pyswisseph. ALL astrology maths lives here. Stateless. `pytest` must pass.
- `apps/web`: Next.js 16 (App Router, cacheComponents on), Tailwind v4, Postgres via `pg`. Read
  `apps/web/node_modules/next/dist/docs/` before using a Next API you're unsure about; params are Promises
  and dynamic data must render inside `<Suspense>`.
- `supabase/migrations`: SQL schema. New tables = new numbered migration file.

## Non-negotiable rules
1. The LLM never computes astrology. It only rewrites copy from computed facts (`lib/llm.ts`).
2. Never send any part of the score to the browser before payment: no digit, no digit count, no blur (owner, 11 Dec).
3. Price is set server-side (`PRICE_PAISE`). Never trust amounts from the client.
4. Payment unlock must be idempotent (`markPaid`) and verified by HMAC (client verify + webhook).
5. No fake urgency, fake counters or fake reviews (India's 2023 dark-pattern guidelines). Social proof = real DB counts only.
6. Roasts: no caste, religion, body, appearance or slur jokes. Varna koota labels are never displayed.
7. Every generated reading ends with the small AI footer ("computed from your details, written with AI help, AI can make mistakes"). "For entertainment only" is retired (owner, 19 Dec) and `check-copy` fails the build if it returns. No health/money/marriage-outcome claims.
8. Birth inputs auto-purge after 30 days (`purge_birth_inputs()`, numerology rows too). Full names are asked for (owner, 19 Dec), but public share cards show the first name only (`publicName`), and names never go to the AI.
10. No literal years in copy (owner, 19 Dec): say "the year ahead". The forecast year lives only in `lib/year/when.ts`; `scripts/check-copy.mjs` enforces it in the build.
9. Smallest correct change. Don't refactor unrelated code.

## Run locally
```
# terminal 1
cd services/astro && pip install -r requirements.txt && uvicorn app.main:app --port 8000
# terminal 2 (needs a Postgres: Supabase local, Docker, or your Supabase dev project)
cd apps/web && cp .env.example .env.local && pnpm i && pnpm dev   # MOCK_PAYMENTS=true for local
```
Tests: `cd services/astro && pytest -q` · Types: `cd apps/web && npx tsc --noEmit` · Build: `pnpm build`

## Next up
v4 relaunch per `docs/design-v4.md` and `docs/research/PLAN.md` (branch `v4-cinematic`).
