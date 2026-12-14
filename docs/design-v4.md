# AstroApocalypse v4: "Cinematic cosmic" build brief

Owner-approved 14 Dec 2026 after the prototype film (`/tmp/cine`, mirrored in `src/app/lab/sky`). This file is the
contract for everyone building v4. Product rules in `CLAUDE.md` still win where they conflict. Research behind every
decision: `docs/research/PLAN.md` and `01–07`.

## 1. The idea in one line

**Your real sky, rewound to the night you were born.** The app opens on tonight's actual sky over your city. You type
your birth date and the sky spins back through the years (long-exposure star trails) and stops on the exact night you
arrived. The camera pans to where your Moon really was. Then a film title card names you: your nakshatra, animal,
temperament and current "era", plus a two-line roast. Everything shown is computed by the engine. Then you add someone
and both Moons appear on one sky.

Positioning (search and meta): *the love calculator with real maths*. Feel: an Apple or Netflix title sequence; slow,
dark, precise, expensive. The jokes are what make it Indian Gen Z; the visuals stay serious.

## 2. Visual language

- **Hero = the real sky** (`<SkyStage>`, `src/components/sky`). Real star catalogue, the real planets at birth from the
  engine (`chart.sky`), a procedural Indian rooftop skyline with a warm city glow, film grain and vignette.
- **UI = film titling on top of it**, always on the dark "ground" below the horizon or dimmed sky:
  - Bodoni Moda (`font-display`, `<Title>`): names, scene titles, big numbers. Italic for one emphasised word.
  - IBM Plex Mono (`<Caption>`, `font-mono`): uppercase tracked captions, dates, coordinates, data.
  - IBM Plex Sans (`font-body`): body copy and buttons.
- **Colours** (`src/styles/tokens.css`): night `#04050A`, bone `#EDE9E1`, sindoor `#D9532F` (the ONE warm accent:
  seal, stamps, warnings), brass `#D8B56A` (the second person's Moon, warm light). Legacy names map:
  lime = bone primary, pink = sindoor, mint = sage.
- **Shapes:** square corners, hairline borders (`--border-*`), no shadows, no gradients, no glows, no glass except the
  6px blur on `.f-panel`, no pills (except tiny dots), **no emoji, no mascot, no AI imagery, no purple, no neon.**
- **Motion:** slow and film-like (`--ease-film`, 0.7–1.2 s scene changes). Opacity + small rise, letterbox bars,
  camera moves in the sky. Nothing bounces, wiggles or confetti-bursts. Reduced motion = static tier (one frame,
  fades only).
- **Primitives** (`src/components/film`): `Caption`, `Title`, `Btn`/`BtnLink` (solid bone = the one primary per
  screen; `line` = secondary; `text`), `Panel`, `Facts`, `Field`, `Seal` (sealed score, no digits), `Letterbox`,
  `EntertainmentNote`. Layout helpers `.f-scene`, `.f-scene__ui`, `.f-grain`, `.f-in`.
- Old `src/components/ds/*` still works and now inherits the tokens; replace it screen by screen with film primitives.
  Do not import `Mascot`/`HeroMascot` anywhere new.

## 3. The sky component (already built, `src/components/sky`)

```tsx
<SkyStage scene={scene} onFrame={(i) => ...} dim={0.4} ref={handle} />
// scenes:
{ kind: "live", place: { lat, lon } }                                   // landing, tonight
{ kind: "rewind", place, birthJd, bodies, ayanamsa?, focus? }          // owner only, right after the form
{ kind: "still", lat, lst, bodies, ayanamsa?, focus?, lines? }         // ID page, share renders (no date needed)
{ kind: "pair", lat, a: bodies, b: bodies, ayanamsa? }                 // pair result; B in brass
```
- `skyBodies(chart, { labels, tone, who })` turns an engine chart into bodies. `chart.sky = { jd, lst, lat, bodies }`;
  `chart.ayanamsa`; `chart.moon.yoni`, `chart.moon.gana` (engine, this branch).
- `onFrame` fires every frame with `{ phase, jd, progress, belowHorizon, tier }`. Update captions through refs, never
  React state per frame. `REWIND` holds the timings (spin ends 5.2 s, arrives 5.5 s, pan 6.1–8.7 s).
- If the Moon was below the horizon at birth, `belowHorizon` is true and the ground turns transparent: say so in a
  caption ("Your Moon was under your feet that night. We made the ground see-through.").
- `handle.snapshot()` returns the composited canvas for share images.
- Tiers: static / lite / full + a frame-time governor; the loop pauses offscreen. Lite downloads 39 KB of stars, full
  248 KB (85 KB gzipped). **Never block first paint on it:** the page renders dark, the sky fades in.
- Test harness: `/lab/sky?scene=live|rewind|still|pair` (noindex, unlinked).

## 4. The funnel (owner decisions 14 Dec)

1. **Land** (`/`): live sky + "This is your sky tonight." + city caption (from Vercel IP geo headers; never stored).
   One primary: "Rewind to the night you were born". Small line: "Free · no sign-up · roast free, full match from ₹49".
2. **Form** (panel on the ground): nickname, birth date (DateSegments), birth city (prefilled from IP city, editable),
   time optional ("Don't know? We'll use noon and tell you what changes"). Notice line instead of the old 18+
   checkbox: "Made for 18+. Nicknames only. Birth details auto-delete in 30 days."
3. **Rewind** (owner's device only): sky spins back; Bodoni year counter; "the sky, the night you arrived" caption;
   pan to the Moon with label.
4. **Cosmic ID title card** (`/id/[id]`, also the end of the landing film): letterbox, "RASHI PATRA · No. XXXX",
   nickname, "born under <nakshatra>", Facts (Moon rashi · Yoni animal · Gana · Era = current mahadasha lord → end
   year), the two-line roast couplet, and a rarity line only if real (share of IDs with that nakshatra, from the DB,
   hidden under 500 IDs). Buttons: **Add someone** (primary) · Share my sky.
5. **Add someone:** pick who (crush / ex / bestie / partner / situationship / sibling / cofounder; never boy/girl),
   then either enter their details, or **send them a link** (`/v/[id]?r=crush`) that opens "Riya wants to check you
   against her sky" with a live sky and the same form. The invitee never sees the inviter's birth details.
6. **Pair result** (`/check/[id]`): pair scene (both Moons, B in brass) → receipt-style "Kundli Milan Rasid": animal ×
   animal, gana × gana, 2–3 lines from computed facts, the pair's type name, and the **Seal** where the score would be.
   **No digit of the score before payment, ever** (not first digit, not digit count, not blurred).
7. **Paywall** (plain, compliant, no roast voice on the decline path): **₹49** opens the full match **for both
   people**; **₹69** adds Kalesh Decoder + Squad credit ("separately ₹107"). "Split it ₹25/₹24" and "Send them the
   pay link" are first-class. Under the button: "One-time. No subscription. No auto-debit." Price disclosed before
   birth details (landing line above).
8. **Paid:** the **eclipse reveal**: B's brass Moon slides across A's Moon; at totality the score fades up in Bodoni.
   Then the **Guna Marksheet** (8 kootas as 8 subjects, marks out of their max, total out of 36, remark per subject),
   fights, red flags, survival tips, next-12-months timeline. After the first purchase: 3-match pack ₹99, Kalesh
   Decoder ₹29 (opt-in, plain).
9. **Day 2+:** Daily Kalesh card (Android web push opt-in after the first ID, never before value).

Parked (keep code, remove every link, redirect the route to `/`, `noindex`): Last Orbit, Kalesh Quest, leaderboards,
coins/streak freezes. Squad is free to start for 3–6 people via a join link; roles are deterministic.

## 5. Copy

Hinglish in Roman script, truck-tailboard couplets (two lines, setup → turn). Relationship type picks the line set.
20+ variants per slot, seeded by the id so two friends don't get the same line. Jargon translated inline ("Gana =
temperament"). The writer (OpenRouter → Claude) only rewrites computed facts; the rule-based bank is the instant
fallback. No caste, religion, body, appearance or slur jokes; varna labels never shown; no health/money/marriage
outcome claims; "For entertainment only" on every result (`<EntertainmentNote>`).

## 6. Privacy (hard rules)

- Public views (anyone with the link) get **no birth date, time or city**: the sky uses `chart.sky.lst/lat` and bodies.
  Only the creator's own browser (anon cookie match) gets the date for the rewind and the "14 APR 2003" caption.
- Inputs purge after 30 days (`purge_birth_inputs()`); extend it to any new table. The purge must also strip
  `chart.sky.jd` and `chart.dasha.birth_utc` from stored charts (the stored `lst`, bodies and computed facts stay so
  paid results keep rendering).
- Nicknames only. Never send nicknames or birth data to the AI (Person A/B labels). Geo headers are used, not stored.

## 7. Performance budgets (₹10k Android, 4G)

- Landing: LCP < 2.5 s, first-load JS < 130 KB gzipped for `/`, CLS < 0.05. The sky never blocks LCP (the title text
  is the LCP element; the canvas fades in).
- Cosmic ID created and shown in < 2.5 s p75 (engine ~50 ms; the AI couplet may arrive late: show the bank couplet
  first, swap in place without layout shift).
- No three.js / Lottie / Rive / Spline. Canvas 2D only.

## 8. Engineering rules for the team

- Branch `v4-cinematic`. Shared working tree: **only touch the paths you own** (see your task). Commit only your
  paths: `git add <paths> && git commit -m "..."`; if `index.lock` exists, wait and retry. Never `git add -A`,
  `stash`, `reset`, `checkout` or `rebase`.
- Dev stack is shared and already running: web `:3000` (Next dev, hot reload), engine `:8000` (reload), Postgres
  `:5433`. Start it with `bash scripts/dev-up.sh` only if it is down. **Never run `pnpm build` in `apps/web`** (it
  breaks the shared dev server); type-check with `npx tsc --noEmit`.
- New tables = new numbered migration in `supabase/migrations` (0009+, claim your number in the task). Apply locally
  with `cd apps/web && node scripts/migrate.mjs` (local DB: `postgresql://postgres@localhost:5433/kk?host=/tmp`).
- Next 16 here: read `apps/web/node_modules/next/dist/docs/` before an API you're unsure of. `params` are Promises,
  dynamic data inside `<Suspense>`, GET handlers that read cookies call `await connection()`.
- Check every screen at 390×844 (and 1440×900) with Playwright screenshots against `localhost:3000`.
- Tests that must stay green: `cd services/astro && pytest -q`, `cd apps/web && npx tsc --noEmit && pnpm test` and
  `node scripts/check-prices.mjs`.
