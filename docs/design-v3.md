# AstroApocalypse design v3: "Instrument"

Owner feedback (11 Dec 2026): v1 (purple + gold) and v2 (midnight lime + sticker mascot) both "look AI".
v3 must look **engineered and structured**, with **crazy-cool animations**, and as un-AI as possible.

The idea: the site is a **precision astronomy instrument and a printed ephemeris**, not a neon app. Think Swiss
railway timetable × NASA mission control printout × an old panchang almanac, typeset by an engineer who is also
very online. The jokes stay; the packaging becomes rigorous. Every animation is driven by **real computed data**
(the chart engine), which is the thing no template can fake.

This doc overrides PRD 03 values (colours, type, radius, shadows, mascot). PRD 01/02 behaviour, copy rules,
a11y, one-primary-per-viewport and the trust zone ROLE all still apply.

---

## 1. Banned (these read as AI / template)

- Dark backgrounds with a single neon accent; purple; any gradient fill; glows; blur halos; glassmorphism.
- Rounded "pill" buttons, big-radius cards, soft drop shadows, offset brutalist shadows.
- Cartoon mascots, emoji, sparkles, confetti, star-speckle backgrounds, floating blobs.
- Centered hero with mascot above headline above pill CTA (the default AI landing layout).
- Generic three-feature-card rows with icons in circles. Testimonial carousels. "Trusted by" rows.
- Fonts: Inter, DM Sans, Bricolage, Space Grotesk, Poppins. Title Case Everywhere. Exclamation marks.
- Fake data in visuals. Every number on screen is real (computed, counted from the DB, or the price).

## 2. Colour (light theme only)

| Token | Value | Use |
|---|---|---|
| `--paper` | `#F2EFE6` | page background (warm, uncoated paper) |
| `--paper-2` | `#E8E4D8` | bands, table stripes, input fill |
| `--paper-3` | `#DCD7C8` | pressed / hover fill, meter track |
| `--ink` | `#14130F` | text, rules, primary button fill |
| `--ink-2` | `#3D3B35` | secondary text (≥ 7:1 on paper) |
| `--ink-3` | `#5F5B52` | muted labels (≥ 4.5:1 on paper, paper-2 and paper-3) |
| `--rule` | `rgba(20,19,15,0.16)` | hairlines, grid |
| `--rule-strong` | `#14130F` | 1px structural rules |
| `--signal` | `#FF4A1C` | the ONE accent: primary CTA fill, live dots, plotted planets, highlights. Ink text on it. |
| `--signal-ink` | `#B02D0A` | signal used as TEXT on paper and paper-2 (≥ 4.5:1) |
| `--verify` | `#1F6B47` | trust zone only: lock/verified marks and the Pay button fill, paper text on it |
| `--error` | `#B3261E` | errors (text ≥ 4.5:1) |

Rules: the page is paper + ink. Signal is rare. If a screen has signal on more than ~5% of its pixels, remove some.
No other hues anywhere except `--verify` inside the payment zone and `--error`.

## 3. Type

- **Display:** Archivo variable (`wght` 100–900, `wdth` 62–125). Headlines are **condensed** (wdth 68–75) and
  heavy (wght 800–850), tight leading (0.92), tracking −0.01em, sentence case. Sizes: mobile H1 44–52px; desktop H1 88–112px.
  Section titles 32/56px.
- **Body:** IBM Plex Sans 400/500/600, 16/24 mobile, 17/26 desktop. Max 62ch.
- **Mono:** IBM Plex Mono 400/500 for EVERY number, degree, coordinate, price, timestamp, label, chip, table cell,
  step counter, eyebrow. Uppercase eyebrows in mono 11–12px, tracking 0.08em, prefixed with a section mark:
  `§ 01 — THE MATHS`, `FIG. 02 — ECLIPTIC, SIDEREAL (LAHIRI)`, `TAB. 03 — ASHTAKOOTA`.
- ₹ uses the `--nf-rupee` glyph font in all stacks.
- Numbers use tabular figures (`font-variant-numeric: tabular-nums`).

## 4. Structure

- 12-column grid, 24px gutters desktop (max 1320px), 4 columns mobile with 16px margins.
- **Visible structure:** a faint vertical grid (1px `--rule` lines at column edges) shows behind the hero and
  section heads on desktop. Sections are separated by full-width 1px ink rules with a mono label row:
  `§ 02` left, section name, page coordinate right (e.g. `26.91°N 75.79°E` of the user's city once known, else `IST`).
- Radius: 0 everywhere. Exception: 2px on inputs and buttons is allowed. Circles only for data (planets, dials).
- Elevation: none. Separation is by rules, fills (paper-2) and spacing.
- Cards are "panels": 1px ink border or paper-2 fill, a mono header strip (label left, id/number right).
- Tables are real tables: hairline rows, mono figures right-aligned, a header row in mono caps.
- Icons: 1.5px stroke, square caps, from the existing <Icon/> set; never in coloured circles.

## 5. Components

- **Primary button:** rectangle, `--signal` fill, ink text (Archivo 700, wdth 100), 56px mobile / 52px desktop,
  2px radius, an arrow `→` in mono. Hover: the arrow slides 4px and a 2px ink underline bar draws left→right
  across the bottom inside the button (200ms). Press: fill darkens 6%. One per viewport, as before.
- **Secondary:** 1px ink outline, ink text, transparent. **Tertiary:** ink text with 1px underline offset 3px.
- **Pay button:** `--verify` fill, paper text, plus a lock glyph. Trust zone panel: 1px `--verify` border, mono
  header "SECURE CHECKOUT · RAZORPAY", the trust lines as a ruled list, refund seal = a circular rubber-stamp
  drawn in `--verify` line art (no fill).
- **Inputs:** "data-entry sheet". Label in mono caps above (`01 · YOUR NAME`), input 52px, paper-2 fill, 1px
  `--rule` bottom border only (2px ink when focused), no box. Errors: `--error` mono text with `ERR` prefix.
  Date = three cells `DD / MM / YYYY` with mono digits; city = combobox whose options show `Jaipur, RJ · 26.91°N 75.79°E`.
- **Chips / segmented:** square-cornered toggles, 1px ink border; selected = ink fill, paper text.
- **Header:** 56px, paper with a 1px ink bottom rule. Wordmark left: the Saturn line glyph + `ASTROAPOCALYPSE`
  in Archivo wdth 75 wght 800 caps. Right: nav in mono caps 12px; "My checks". Desktop header CTA same rules as before.
- **Footer:** an ink block (inverted: ink background, paper text) styled like a colophon: columns, mono, the
  "For entertainment only" line, a tiny "Computed with Swiss Ephemeris · Lahiri ayanamsa · build {sha}" line.

## 6. Brand mark (replaces the mascot)

The cartoon mascot is removed everywhere. The mark is a **line-drawn Saturn**: a circle and a tilted ellipse
ring drawn as a single-weight ink stroke (technical-drawing style), with a small `--signal` filled dot at the
ring's front-right intersection. Files: `public/brand/mark.svg` (ink) and `mark-paper.svg` (paper on ink).
Favicon, app icons, OG and share cards use it. Where a mascot used to give feedback (computing, error, 404,
paid), use the **instrument** instead (see §7) or a mono status line. No characters.

## 7. Signature motion (all real data, all reduced-motion safe, transform/opacity/stroke-dashoffset only)

Shared primitives live in `src/components/instrument/` (built by the lead):

1. **`<ZodiacWheel />`**: sidereal zodiac dial: outer ring with 360 one-degree ticks (5° and 30° longer),
   12 sign sectors labelled in mono (`MESHA ♈︎`-free: just `MESHA 00°`), inner ring with the 27 nakshatras.
   Planets are small ink circles with 2-letter mono labels (`SU MO MA ME JU VE SA RA KE`) placed at their
   **actual sidereal longitudes** (today's transits on home, the user's chart on results). On mount: rules draw
   in with stroke-dashoffset (900ms, staggered), then planets travel from 0° Mesha to their positions along the
   ring (1200ms, ease-out, 60ms stagger). The selected/hovered planet shows a leader line to a mono readout
   (`SA 22°14′ KUMBHA · R`). Scroll rotates the whole dial (−0.04°/px, max 30°).
2. **`<KundliChart />`**: North-Indian diamond chart (the classic square with diagonals and the inner
   diamond). Lines draw themselves (stroke-dashoffset), house numbers appear, then planet labels drop into their
   houses. Used on the computing screen and the report.
3. **`<SplitFlap value="62" />`**: departure-board digits: each character flips through intermediate glyphs
   (60ms per flip, max 8 flips, staggered 40ms) before settling. Used for prices, the score reveal, counters.
4. **`<ComputeLog lines={...} />`**: a mono terminal-style log that prints real steps with real values as the
   check computes: `› RESOLVE  Jaipur, RJ → 26.912°N 75.787°E  IST +05:30 ........ ok`
   `› JULIAN DAY  2452744.354 ........ ok`, `› AYANAMSA  Lahiri 23°51′ ........ ok`,
   `› MOON  Simha 14°02′ · Purva Phalguni pada 1 ........ ok`, `› ASHTAKOOTA  8/8 kootas ........ ok`.
   Characters type at ~4ms each, the dots fill, `ok` lands in ink. Values come from the client inputs (city
   coords from cities.json) and, once the API responds, from the result.
5. **Shutter reveal**: the locked score is a solid ink redaction bar `██ /100` with the mono label
   `SEALED · UNLOCK TO READ`. On payment success the bar splits into horizontal slats that rotate open
   (venetian-blind, 700ms, 30ms stagger) and the SplitFlap lands on the real score.

Section entrances: 1px rule draws across (400ms), then the mono label types, then content fades up 8px
(240ms). No bouncing, no springs, no parallax blobs. Respect `prefers-reduced-motion`: everything appears in its
final state, the wheel shows planets at rest.

## 8. Page direction

- **Home hero (desktop):** left 7 cols: mono eyebrow `FIG. 01 — THE SKY RIGHT NOW · {date} {time} IST`, H1
  (condensed, huge): "Kindly check your kundli before you text back." with "kundli" in `--signal-ink`, subhead,
  primary CTA, then a 3-row mono spec table (`ENGINE  Swiss Ephemeris` / `MATCHING  36-point Ashtakoota` / `DATA
  auto-deleted after 30 days`). Right 5 cols: the live ZodiacWheel with today's planets and a readout list.
  The check form card sits below the fold on desktop? NO: keep PRD 02's form-in-hero: the wheel goes behind/above
  the form as a large faint dial bleeding off the top-right, and the form panel sits in cols 8–12 over it.
  Mobile: eyebrow, H1, subhead, CTA, then a compact wheel (full width, 1:1) with the readout.
- **Free result:** a "report cover" layout: mono header strip `CHECK № qKSMMY2N · PARTNER · 11 DEC 2026`,
  the two names large, the two charts' key facts as a 2-column ruled table (Sun, Moon rashi, Nakshatra, Lagna),
  the score as the **redaction bar** (no digits at all), the roasts as numbered findings
  (`F-01 · Tara · Moon in Simha`), locked sections as redacted table rows, then pricing as a ruled table of
  tiers (radio rows), then the trust zone.
- **Report:** typeset like a technical report: numbered sections, TAB. 01 Ashtakoota as a real table with bars
  drawn as thin ink lines, the KundliChart for each person, findings as numbered items with evidence in mono.
- **Extras:** same system; each page opens with a FIG./TAB. element relevant to it.

## 9. Product changes bundled with v3

- **No first digit, ever, before payment.** The API stops sending `firstDigit`; the UI shows the redaction bar.
  Share cards (unpaid) show the sealed bar too: "Score sealed. Check yours before you text back."
- **No 18+ checkbox.** Replace it with one mono line under the Reveal button: "By revealing, you confirm you're
  18+ and okay using their details · Privacy". The client always sends `consent: true` on submit.
  Same for Squad / Roast / Challenge forms.
