# AstroApocalypse relaunch plan (14 Dec 2026)

Synthesis of docs/research/01–07 (about 40k words, sourced). Owner decisions marked **[DECIDE]**.

## 1. The diagnosis (why v1–v3 failed)

- **Nothing worth posting.** The free result is two one-line roasts and a hidden score. Share cards carry no roast, no
  label, nothing about the poster (07 §4–6).
- **It looks like AI** because it IS the AI default: Bricolage + JetBrains Mono are on Anthropic's own "distinctive
  fonts" list, dark + neon, radii, pills, a sticker mascot, fade-up on everything (02 §1.3).
- **Too much friction before the first payoff:** 6 fields + a checkbox + about 10 taps, and the user must know the other
  person's birth city (07 §2).
- **The engine computes gold the UI never shows:** yoni animal, gana (Deva/Manushya/Rakshasa), dasha "eras" with end
  dates, Manglik cancellations, yoga badges, the chemistry index, archetype names (07 §6).
- **No loop:** shared links show a generic preview, there is no "run yours against me" form, one person pays and the
  other gets nothing (01, 05).

## 2. The concept

**"Your cosmic paperwork."** India's most bureaucratic ritual, kundli milan, handed back to Gen Z as a joke: a
roasting almanac that issues you official-looking documents about yourself and the people in your life. Real Vedic
maths, Hinglish humour, documents you want to post.

**Positioning line:** *the love calculator with real maths.* "Love calculator" has about 1M searches a month and sits
on toys with no maths (03).

## 3. The new funnel: solo first, pair by invitation

1. **Land.** The first screen is today's tear-off almanac leaf (real tithi/nakshatra from the engine and a one-line roast
   of the day), with "Form 36-G" underneath asking only *your* nickname + birth date (city and time optional, to sharpen
   it). No headline-plus-CTA hero. (02, 07)
2. **Free, in about 2 s: your Cosmic ID** (a "Rashi Patra" document). It shows:
   - Moon sign + nakshatra + pada;
   - yoni animal;
   - gana;
   - current dasha "era" with its end year;
   - top yoga badge;
   - archetype title with honest rarity;
   - a two-line roast couplet.

   One true strength in each (people avoid bad news). **The Roast Poster share card** is its share artifact.
3. **"Check someone against you":** pick who they are (crush / ex / bestie / partner / sibling / situationship / cofounder;
   You/Them, never Boy/Girl). Then either enter their date, or **send them a link** that opens "run yours against
   <you>" with you prefilled. The invite path removes "I don't know their birth city" and makes every share a
   recruitment.
4. **Free pair result: the Kundli Milan Rasid** (receipt), showing:
   - animal × animal;
   - gana × gana;
   - 2–3 "offence" lines from computed facts;
   - the pair's type name;
   - **score sealed** under a stamp ("36 mein se: SEALED"). Owner decision 11 Dec: no digit before payment, ever.
5. **Paywall (two options, plain, compliant):** **₹49** opens the full match **for both people**; **₹69** adds Kalesh
   Decoder + Squad credit ("separately ₹107"). "Split ₹25/₹24" and "send them the pay link" are first-class. Under the
   button: *One-time. No subscription. No auto-debit.* The paywall is disclosed before birth details ("roast free, score
   from ₹49"). The decline path stays plain, with no roast voice (dark-pattern fines in 2026: 04).
6. **Paid:** the **scratch-card reveal** (GPay-style) of the real score, then the **Guna Marksheet** (8 kootas = 8
   subjects, out of 36, with remarks), fights, red flags, survival tips and the next-12-months timeline. Hero share card:
   the Marksheet.
7. **After the first purchase:** a 3-match pack ₹99 and Kalesh Decoder ₹29 (opt-in).
8. **Day 2+:** Daily Kalesh (one screenshot-able card a day) via Android web push; "add another person".

**Squad** becomes free to start and link-joinable for 3–6 people. Its deterministic roles ("Chaos Agent", "The Glue") are
the group-chat card. **Cut/park:** Last Orbit game, Kalesh Quest, leaderboards, coins and streak freezes (07 §5).

## 4. Art direction **[DECIDE: A or B]**

- **A. Jantri Press (recommended by research):** a railway-bookstall almanac that started roasting people.
  - Colours: newsprint `#EFE6D2`, paper `#FBF7EC`, ink `#15120E`, jantri red `#C81D11`, neel blue `#1B3FA0` (stamps and
    ballpoint), haldi `#F2B705`.
  - Type: Rozha One headlines, Anek Latin UI, Martian Mono numbers.
  - Layout: ruled almanac grid, two-ink offset printing, rubber stamps rotated across grid lines, a matchbox-label
    generator per pair, the diamond kundli chart as the astrology signal.
  - Motion signature: the stamp *thunk* (scale + ink spread + 20 ms vibration), a tear-off calendar leaf that follows your
    finger, receipt feed, date-flip numerals.
- **B. Platform No. 36:** the railway weighing machine that prints your fortune on a ticket.
  - Colours: board yellow `#FFD400`, black, machine red.
  - Split-flap boards, coin-op ticket cards.
  - Louder and more toy-like; less directly "astrology".

Both: no mascot, no AI imagery, no gradients, glows, pills or emoji. Hinglish in Roman script; Devanagari only as
subsetted display accents; nicknames never transliterated. "Maths by Swiss Ephemeris, jokes drafted by AI from the maths"
goes in the footer, not the headline.

## 5. Motion and tech (all real data, tiered for a ₹10k phone)

- **Ship-first set (no libraries, under 8 KB):** scratch-card reveal; haptic + opt-in sound vocabulary; View-Transition
  morphs (name chips fly from the form into the document); scroll-scrubbed koota bars; decode-text for computed facts;
  the stamp thunk.
- **Full tier only:** OGL (13 KB) real sky of both charts for the result hero and share image.
- **Tiers:** static / lite / full (reduced-motion, Save-Data, deviceMemory, WebGL2) plus a frame-time governor. The lite
  tier never downloads WebGL. No three.js, Rive, Lottie or Spline.
- **Share images:**
  - server `next/og` for link previews (per-check 1200×630 + 800×800, under 300 KB);
  - story cards 1080×1920 with a 1080×1350 core;
  - an optional client-rendered sky PNG.

## 6. Copy system

Two-line couplets (truck-tailboard style), Hinglish first, with relationship type selecting the whole line set. 20+
variants per slot so two friends never get the same sentence. The AI writer runs on Claude via OpenRouter (paid key)
with no free-tier throttle; the rule-based bank is rewritten in the new voice as the instant fallback. Jargon is
translated inline.

## 7. Growth plumbing (before any seeding)

- Per-check OG preview on every shared link.
- `astroapocalypse.com` live.
- robots + sitemap.
- Programmatic SEO pages (1,296 nakshatra-pair + 144 rashi-pair, plus yoni/gana explainers) ending in the one-field form.
- Channel-tagged share links.
- A five-number funnel dashboard (result → share → link open → recipient result → pay): judge by K-factor, not taste.
- UPI return hardening: order in the URL, poll on return, "I paid, still locked" button, webhook reconcile.

## 8. Launch

- One campus at a time.
- An Add Yours template from the brand account.
- College + heartbreak meme pages, 7 Jan → 14 Feb window, about ₹1.5–2.5 lakh after live quotes.
- No paid reach until one card brings in more than one new result.
- Valentine's Week pack + gift-a-scan.

## 9. Owner decisions

1. **[DECIDE] Art direction A or B** (mock-ups provided).
2. **[DECIDE] Solo-first funnel** (free Cosmic ID from one birth date, pair by invitation): recommended yes.
3. **[DECIDE] Cut list:** park Last Orbit, Quest, leaderboards, coins: recommended yes.
4. **[DECIDE] Pricing:** ₹49 match (opens for both) / ₹69 bundle; ₹99 3-pack and ₹29 decoder after first purchase;
   split pay.
5. **[DECIDE] Audience 18+ only** (DPDP child-data rules from May 2027; NGL precedent): recommended yes.

Settled already: score fully sealed before payment; no 18+ checkbox (a notice line instead).

## 10. Build team (after sign-off)

- **Design system + brand:** tokens, fonts, document components, stamps, matchbox generator, the kundli SVG.
- **Landing + almanac leaf + Form 36-G + SEO pages.**
- **Cosmic ID + pair flow + invite links** (engine fields surfaced via check-view; the score stays sealed).
- **Paywall/checkout + scratch reveal + Marksheet report** (UPI hardening).
- **Share cards + OG images + story PNGs.**
- **Copy system + writer prompts + fallback bank** (Hinglish couplets).
- **Squad + Daily Kalesh + web push.**
- **QA team (independent):** PRD/plan acceptance, low-end device performance, legal/dark-pattern review, load test.
