# QA report: AstroApocalypse v4 (branch `v4-cinematic`)

Independent pre-launch QA, 14 Dec 2026. Read-only on app code. Tested against the production build `:3100`
(fake Razorpay, real HMAC flow), dev `:3000` (MOCK_PAYMENTS) for the clicked mock unlocks, engine `:8000` and local
Postgres. Scripts and screenshots are in `/tmp/qa` (`seal.py`, `privacy.py`, `pay*.py`, `funnel.py`, `shots/`).
Test rows (IDs, checks, orders, years) were created in the local DB.

## Blocker

**B1. Public sky data gives away the exact birth date, time and city (§6, rule 8 intent).**
Public views send `sky.lat` (2 dp), `sky.lst` (3 dp) and RA/Dec of every planet to 3 dp, plus each planet's degree to
4 dp (`lib/cosmic.ts:76-79` idView `sky`, `lib/check-view.ts:43-50` `skyChart`, also the `/id` and `/v` OG images).
The Sun, Saturn and Moon positions fix the moment of birth, and `lst` minus sidereal time gives the longitude.
- Repro: `GET /api/id/<id>` as a stranger, then a 60-line pyswisseph search (`/tmp/qa/invert.py <id>`) returns
  `1999-05-14 03:00 UTC, lat 26.9, lon 75.79`: exactly the input (14 May 1999, 08:30 IST, Jaipur).
- The same works on `GET /api/check/<checkId>` → `sky.a`, so **the invitee recovers the inviter's birth details**
  from the pair scene (verified on an invite-created check).
- Design §3/§6 allows lst/lat/bodies, so the fix needs an owner call: for example coarsen what public views get
  (round bodies to whole degrees, drop the Sun and slow planets or jitter them, round `lst` and `lat`), or render
  public skies from the Moon only. Note that even 1° rounding still gives the date to about a day.

## Should-fix

**S1. The purge leaves birth moments in `scans.result` (§6).** `purge_birth_inputs()`
(`supabase/migrations/0009_cosmic_year.sql:37`) clears `scans.a_input/b_input` but not
`result.a|b.sky.jd` / `result.a|b.dasha.birth_utc`. It strips them only from `cosmic_ids.chart`.
Repro (in a transaction, rolled back): backdate `inputs_purge_at` on a scan, `select purge_birth_inputs()`. The result
afterwards still has `result.a.sky.jd=2451312.625` and `result.a.dasha.birth_utc=1999-05-14T03:00:00+00:00`.

**S2. A paid 2027 opens all 12 months to anyone with the link.** `yearView` (`lib/year/server.ts:31-35`) passes
`row.paid` to `composeYear` and ignores `owner`. Its own comment says "Public viewers see the free view."
Repro: buy `year_full` for year Y, then `GET /api/year/Y` with no cookie returns `content.months.length == 12`.
`/2027/Y` renders them for strangers too.

**S3. A ₹69 bundle on an "I know their details" match can't give person B a 2027.** `/api/pair` (add path,
`lib/pair.ts:28`) stores `b_cosmic_id = NULL`, so `unlockBundleYears` / `bundleCovers` only cover A. The paywall
promises "Each person's full Your 2027 too". Repro: add-path pair, then buy the bundle, then B makes their own sky and
2027 with the same details. Result: B's `paid=false`. A's is paid.

**S4. Refunds don't re-lock 2027 rows.** `refund.processed` (`app/api/razorpay/webhook/route.ts:28-35`) re-locks the
check only. After a refunded bundle, A's 2027 stays `paid=t` (the check goes back to `-/false` and the report to 402).
After a refunded `year_full`, the order is `refunded` but `years.paid` stays `t`.

**S5. Text overlaps the sky labels on the Rashi Patra card (390×844).** The Moon label "Chandra / MESHA 09° ·
ASHWINI" sits on top of the "RASHI PATRA · NO. …" kicker, and the Moon disc sits on the "R" of the nickname, at the
end of the landing film and on `/id/<id>`. Screenshots: `/tmp/qa/shots/dev-07-card.png`, `dev-08-id-page.png`,
crop `/tmp/qa/crop-card.png`. This depends on where the Moon is focused, so it happens on every card.

**S6. Hydration mismatch on `/id/<id>/add`.** `components/cosmic/AddSomeone.tsx:16` builds the invite URL with
`typeof location !== "undefined"`. The server renders `/v/…` and the client renders `http://host/v/…`, which gives
React "Hydration failed…" (it shows as the dev "1 Issue" badge). It was the only console error in the whole funnel.

## Nits

- N1. The `/check/<id>` title renders twice: "Kundli Milan Rasid | AstroApocalypse · AstroApocalypse"
  (`app/check/[id]/page.tsx:7` plus the layout template). `/check/<id>` and `/2027/<id>` use the generic site OG image.
  `/id` and `/v` keep the generic `og:title`/`og:description` (generateMetadata sets no `openGraph`).
- N2. "Rashi Patra · No. {id.toUpperCase()}" (`components/cosmic/IdCard.tsx:18`): ids are case-sensitive, so the
  printed number doesn't match the URL.
- N3. The legacy `/api/card/<id>` (v3 look: mascot, lime frame, score "/100", QR to legacy `/c/<id>`) is still public
  and is the `og:image` of `/s/<id>`. It is sealed ("?") before payment. It goes against §2 (no mascot) if anyone
  shares it.
- N4. 2027 "Dates to save" is not in date order ("10 Feb: Budh vakri" comes after "27 Nov"): `lib/year/compose.ts:90-93`
  appends the Mercury retrogrades after the ingresses.
- N5. Split pay: before part 1 is paid, a second person who taps "Split" gets the same part-1 Razorpay order
  (`app/api/checkout/route.ts:85,91-98`). If both pay, one payment is refused or wasted. Consider giving part 2 to a
  different anon.
- N6. Copy to review: the marksheet shows the koota name "Varna" as the subject's Sanskrit caption (no class labels
  are shown). `YEAR_LINE.strong[0]` "Jo shuru karoge, chal padega" reads as an outcome promise
  (`lib/year/lines.ts`). The paid report's koota title is "Physical instincts (Yoni)".
- N7. The free 2027 view includes a 12-band `strip` (bands only, no month text). That matches the comment in compose.ts.
  Flagging it only because the brief says "never all 12 months".

## Verified passing

- **Seal (rule 2):** before payment, `/api/check/<id>` (owner and stranger) has no digit outside `id`/`sky`, and no
  guna/score/koota keys. `/api/checkout/state` holds payment state only. `/api/check/<id>/report` returns 402.
  `/check/<id>` HTML and metadata are static and carry no score. `/api/card/<id>` (story and square) shows "?".
  `/check/<id>/opengraph-image` returns 404 (no route). `/s/<id>` redirects to `/check/<id>`. The receipt screenshot
  shows the seal with "?" only.
- **Privacy, literal fields:** public `/api/id`, `/id`, `/v`, the OG images, `/api/year/<id>`, `/2027/<id>` (non-owner),
  `/api/check`, the invite response and the invitee's views contain no birth date, time, place name, `jd` or
  `birth_utc`. The owner alone gets `birth` (`jd` and the label). No birth data is in the paid report JSON. The AI gets
  "Person A/B" (`lib/llm.ts`).
- **Owner-only:** `/api/pair` POST and `/api/year` POST with another cookie return 403. `/id/<id>/add` as a stranger
  redirects to `/v/<id>`. `/v/<id>` as the owner redirects to `/add`.
- **Payments (rules 3–4):** tampered `amount`/`amount_paise`/`price` are ignored (₹49/₹69/₹99/₹49 charged). Legacy
  tiers and products (`single`, `squad`, `roast_pack`) return 400 "isn't sold". A bundle split returns 400. A forged
  verify signature and a forged webhook signature return 400 and nothing unlocks. Verify replay (same or new payment id)
  returns `scanId:null`. A webhook replay with the same event id returns `duplicate:true`. A new event id is a no-op.
  One `payment_success` event per order. `/api/checkout/mock` returns 404 in prod. Split ₹25 → still locked (state
  `paid:[1], next:2, nextPaise:2400`, report 402, bundle 409) → ₹24 → `match`. The bundle unlocks the check plus A's
  existing 2027 and B's 2027 created after the purchase (invite path); an unrelated 2027 stays locked. `year_full`
  unlocks only that year. Pack: ₹99 gives 3 credits; redeem is idempotent (spent once). A stranger's redeem returns 402.
- **Dark patterns (rule 5):** no urgency, counter or review copy anywhere (grep plus rendered pages). Rarity is hidden
  under 500 IDs. `/api/stats` is a real `count(*)`. The decline path is a plain "Not now". The default tier is the
  cheaper match. "One-time. No subscription. No auto-debit." sits under the buttons. The pack offer is plain and
  opt-in.
- **Content (rules 6–7):** no caste, religion, body, appearance or slur terms in `lib/copy/*`, `lib/year/lines.ts` or
  `lib/writer/*` banks. There is a BANNED regex and validator. No varna class labels in the free or paid JSON.
  "For entertainment only" shows on `/id`, `/2027/<id>`, `/check/<id>` (in the page body and footer) and on every
  crawled page.
- **Funnel at 390×844 (dev, mock):** opening film, live sky (button after ~3.8 s), form, rewind (year counter), "14 MAY
  1999 · 08:30 · JAIPUR" arrival, card at `/id/<id>`; `/2027/new` → 4 questions → reading → simulate unlock → 12
  months; `/id/<id>/add`; `/v/<id>` invite (second browser) → form → `/check/<id>` → paywall → dev pay → eclipse reveal
  (17½/36) → marksheet → pack offer. The inviter also sees the paid match. No horizontal overflow on 12 pages. No
  console errors as a stranger on prod, apart from S6.
- **Parked routes:** `/orbit`, `/quest`, `/leaderboard`, `/roast`, `/decode`, `/squad` and their sub-paths return 307
  to `/`. No link to them on any rendered v4 page (the remaining links live only inside parked code). No "Swiss
  Ephemeris" text in `src` or the rendered pages.
- **Suites:** `pytest -q` 162 passed. `npx tsc --noEmit` clean. `pnpm test` 41/41. `check-prices` ok.
