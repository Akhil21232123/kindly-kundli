# 07 · Brutally honest audit of the current product (R7)

Audited 14 Dec 2026 as a growth PM, a UX researcher and a 19-year-old in Pune.

## How this was checked (and what was not)

- **Live site:** https://astroapocalypse.vercel.app, pages `/`, `/check`, `/roast`, `/decode`, `/squad`, `/daily`,
  `/quest`, `/orbit`, `/leaderboard`, `/how-we-calculate`, read through a text fetcher (HTML only, no JS).
- **Code:** `main` at `cd13073`; parked branch `v3-instrument-wip` (`55a646c`, 190 files changed) and its `docs/design-v3.md`.
- **Screens:** the existing captures in `/tmp/lime_shots/` and `/tmp/lime_shots/e2e/` (current "Midnight lime" build, 390 and 1440 wide).
- **Real copy:** I ran the repo's own engine (`services/astro/app`) and the repo's own rule-based writer
  (`apps/web/src/lib/writer/fallback.ts`) on six invented pairs (Pune, Delhi, Mumbai, Jaipur, Bengaluru, Lucknow births, 2002–2007).
  Harness: `/tmp/audit/gen/gen.py` and `/tmp/audit/gen/run.ts`.
- **Not done, and why:** this sandbox's network blocks `astroapocalypse.vercel.app` for shell tools (proxy 403), so I could
  not run Playwright against the live URL or `POST /api/check`. No new screenshots were taken and no live AI-written
  (Gemini) lines were sampled. Every quoted report line below is rule-based output. That is still what most users
  would see at any real volume (finding 3.1).
- Evidence labels used below: **[live]** seen on the live HTML, **[code]** read in the repo, **[run]** produced by running the
  repo code, **[shot]** seen in an existing screenshot, **[unverified]** needs a human check.

---

## 0. The one-paragraph verdict

The engineering is careful and the engine is genuinely good. The product around it is a compliance-grade checkout
funnel wrapped around a joke that lasts two sentences. A visitor types about 6 fields per person, waits, and gets
**two one-line roasts and a blurred digit**. The funniest and most personal things the app can compute (your nakshatra
animal, your gana, your archetype title, your current dasha "era", Sade Sati) are either paywalled, hidden in a chip,
or never shown. Nothing a user receives for free is something they would post. The paid report reads like a horoscope
filled in from a form, because it mostly is one. And the share link previews as the same generic card for everybody.
The owner's "looks AI" instinct is right, but the look is the smaller problem. The bigger one is that the free output has
no identity payload and no reason to be sent to anyone.

---

## 1. First 5 seconds (19-year-old, Pune, mid-range Android, arrived from a WhatsApp link)

**1.1 What they see.** [shot `home_m_top.png`] A lime cartoon Saturn sipping chai, the kicker "REAL ASTROLOGY LOGIC. UNREAL FUN.",
the H1 "Kindly check your kundli before you text back.", then: "Swiss Ephemeris maths, the classical 36-point Guna Milan,
and a roast your group chat will screenshot." CTA: "Check our match — free". Under it: "No login · No card · Result in 30 sec".

**1.2 What they understand.** "Some kundli matching thing." The H1 is the best line on the site and it lands. Everything after
it is the product arguing for its own credibility. "Swiss Ephemeris" means nothing to a 19-year-old; it is the first noun
in the subhead and the first card below the fold ("Swiss Ephemeris — the planetary engine pro astrology software uses").
The page claims a roast "your group chat will screenshot" instead of showing one in the first screen.

**1.3 What they feel.** Mild curiosity, zero urgency, zero "this is about me". There is no face, no name, no live result,
no number, no motion that reacts to them. The fold is headline + button, the exact layout `docs/design-v3.md` §1 lists as
"the default AI landing layout".

**1.4 Where it reads as "AI".**
- Near-black page, one neon accent, pill buttons, rounded cards, cute mascot, three icon-feature cards. This is the house
  style of every generated landing page in 2026.
- The copy rhythm: "Real astrology logic. Unreal fun." / "The maths is real. The jokes are ours." / "Free first. Pay only if
  you want the full story." / "Fair questions. Straight answers." Four headings on one page built on the same two-beat
  antithesis [live]. One is a voice. Four is a template.
- "Riya × Arjun" as the sample couple, "Karka moon says 'I'm fine.' Simha moon hears 'please perform.'" as the sample line.
  The line is good. It is also hand-written marketing copy (`components/home/data.ts` `ROASTS_PARTNER`), and the real
  product never produces a line of that shape (see 3.3).

**1.5 Where it is boring or confusing.**
- The landing page has **11 h2 sections** [live], including an FAQ that appears twice ("Fair questions. Straight answers."
  and "Questions, answered") and "This is what lands in your group chat" twice.
- The nav offers 6 products before the visitor has tried one: Compatibility, Rashi Roast, Kalesh Decoder, Squad,
  Daily Kalesh, Last Orbit.
- "Kalesh" is used as a brand word everywhere. It is North-Indian internet slang; a Pune, Chennai or Kochi teen may not
  feel it. Thin evidence, my judgement.
- The page says "Sidereal · Lahiri … not the Western tropical zodiac", then every result chip shows the **Western tropical
  Sun sign** next to a Sanskrit Moon rashi: "Taurus · Meena moon × Scorpio · Mesha moon" [shot; code `lib/check-view.ts`
  uses `sun_sign_western`]. Two zodiacs and two languages in one line, unexplained.

**So for AstroApocalypse:** make the first screen the product, not a pitch for it. One input (your birth date) above the
fold that returns a personal label in under two seconds (e.g. "Rakshasa gana · Tiger yoni · in your Rahu era"), with the
credibility line demoted to a footnote. Cut the landing page to hero, one live example and the form.

---

## 2. Funnel friction, step by step

Counts are for the main compatibility flow on mobile, minimum path, birth times skipped. [code `components/check/CheckFlow.tsx`]

| Step | What the user does | Taps | Typing | Moment of doubt |
|---|---|---|---|---|
| Landing | Tap "Check our match — free" (scrolls to the form) | 1 | – | "Is this a form?" Yes, a two-step one. |
| Step 1 (you) | Relationship chip (default Partner), name, DD/MM/YYYY, city search + pick, "Next — about them" | 3–4 | name + 8 digits + 2–4 letters | "Add birth time (sharper score)" implies my result is blunt without it. |
| Step 2 (them) | Name, DOB, city + pick, **consent checkbox**, "Reveal our score" | 4 | same again | I may not know my crush's birth year or city. No "not sure" path. The checkbox is a legal speed bump on the emotional peak. |
| Wait | "Reading the stars…" | 0 | – | Fine. Up to 4.5 s while the AI copy is awaited [code `writer/index.ts` `FREE_WAIT_MS`]. |
| Free result | See "Ooh. Your score starts with a 6.", a blurred card, 2 one-line roasts, 3 locked rows | 0 | – | **"That's it?"** This is the biggest drop in the product. |
| Paywall | Tier is preselected (₹49), tap "Unlock for ₹49" | 1 | – | Three tiers appear at the moment of decision; "Single Scan ₹29 – your own chart" answers a different question from the one I asked. |
| Pay | Razorpay sheet → pick UPI app → approve in app → return | 3–4 + PIN | UPI PIN | Normal UPI friction. Well engineered (QA M37–M46). |
| Report | Confetti, score, then a **6,765 px tall** page at 390 wide [shot `m390-16-report-full.png`], roughly 8 screens | scroll | – | A "Save this forever" sign-in sheet rises over the report at 40% scroll or 20 s [qa-report M48], before the user has finished reading. |
| Share | Share buttons are at the very bottom, under "Share it before you text back" | 1–2 | – | Nothing on the page is shaped like a thing to send. |

Totals: **6 required fields + 1 checkbox, about 9–10 taps and 30+ keystrokes** before the first payoff, and the payoff is two
sentences. The side products ask for more for less: Kalesh Decoder shows **9 inputs** plus a chip group [live `/decode`];
Squad needs a squad name plus your own details before anyone else can join [live `/squad`]; Daily Kalesh, a free daily
habit product, opens with a 12-button "First, your Moon rashi" picker and shows no forecast at all until it is answered [live `/daily`].

Specific doubts worth fixing:

- **2.1 The free result gives the visitor almost nothing they did not type.** Sun sign and Moon sign chips, one roast line each,
  three blurred bars with titles like "What starts your fights". Real example [run]: "Aditi's Mercury is debilitated in Pisces.
  Explains a two-line plan in a long voice note. With a sequel." That is the whole free product for Aditi.
- **2.2 The first-digit tease is the hook, and v3 already plans to remove it.** Live copy: "Your score starts with a 6. Unlock the
  other digit and everything behind it." Paying ₹49 to learn whether it is 61 or 68 is a weak reason to pay. The parked v3
  spec replaces it with a redaction bar and "SEALED · UNLOCK TO READ" (`design-v3.md` §9), which removes even that.
  The two `CLAUDE.md` versions in circulation disagree on this rule (first digit vs fully sealed), so the team has not settled it.
- **2.3 "Time unknown — score may shift ±2"** sits directly under the score [shot]. It is honest, and it tells the buyer that the one
  number they are paying for is approximate.
- **2.4 Scores skew low and the scale is unexplained.** Score = Guna Milan ÷ 36 × 100, linear [code `main.py` `_guna`]. My six
  random pairs scored 72, 36, 74, **17**, 28, 67 [run]. Classical matchmakers call 18/36 acceptable, which is "50/100" here and
  reads like a fail. A bestie pair got 17/100 with a Nadi dosha, a marriage-lineage rule, applied to two friends.
  Six pairs is a tiny sample; treat the distribution as a hypothesis to test over 1,000 random pairs.
- **2.5 No reason to come back tomorrow** unless the user finds Daily Kalesh in the menu and sets it up from scratch. The check does
  not hand its already-computed Moon rashi to `/daily`.

**So for AstroApocalypse:** restructure as *solo first, pair second*. One person's DOB (3 inputs) returns a rich, free, shareable
identity card immediately. "Now add them" is step two, and for crush/ex the other person should be invited by link to add
their own details (the `/c/[id]` challenge flow already does exactly this, it is just buried after the result). Move the
18+/consent text to a line under the button, as v3 already specifies. Sell depth (the pair reading), not a digit.

---

## 3. Copy and humour quality

### 3.1 Most users will never see the AI writer

[code `lib/writer/ai.ts` `LIMITS`] On the Gemini free tier the defaults are 8 requests/minute and **230 requests/day with 100
reserved for paid reports**. So roughly 130 free checks a day get AI-written roasts. Check number 131 onward, and any burst
above 8 a minute, gets the template writer. A viral day is 10,000+ checks. The "AI writes ONLY from computed facts, and it's
funny" promise in the brief is, at scale, a library of about 90 fixed roast lines.
Even the team's own e2e screenshots show template lines ("Riya's Saturn is debilitated in Aries. Discipline starts every
Monday. Every single Monday." is `DEBIL.Saturn[0]` verbatim).

**So for AstroApocalypse:** either budget for paid inference per check (the code already prices it: ₹0.15 free, ₹2 report) or
treat the template library as the real product and make it 10× larger and pair-aware. Do not launch on the free tier.

### 3.2 Fifteen real lines, rated

All [run], rule-based writer, seeds `seed0..5`. Scale 1–5. "Hinglish" = any Indian-English or Hindi flavour at all.

| # | Where | Line | Funny | Specific to the person | Hinglish | Repeats? |
|---|---|---|---|---|---|---|
| 1 | Free roast | "Dev's Mars is debilitated in Cancer. Fights back exclusively through passive-aggressive reels." | 4 | 2 (anyone born in the same ~6 weeks) | no | no |
| 2 | Free roast | "Ananya was born with Mercury retrograde. 'Seen' is a complete reply, apparently." | 4 | 2 | no | no |
| 3 | Free roast | "Ishaan's Moon is debilitated in Scorpio. Says 'I'm over it' while very much not over it." | 3 | 2 | no | no |
| 4 | Free roast | "Aditi's Mercury is debilitated in Pisces. Explains a two-line plan in a long voice note. With a sequel." | 4 | 2 | no | no |
| 5 | Free roast | "Kabir's Mars is combust. Big energy, zero follow-through, maximum drama in between." | 2 | 2 | no | **same line for Priya** in another check |
| 6 | Free roast | "Rohan has Budhaditya yoga: Sun and Mercury together. Smart, and absolutely makes sure you know it." | 2 | 1 (4 of my 12 people have this yoga) | no | no |
| 7 | Free roast | "Tara's Mercury is combust, sitting too close to the Sun. Thinks it, says it, regrets it. In that order." | 3 | 2 | no | **same line for Nikhil** |
| 8 | Chemistry | "Easy, flowing attraction. Attraction with receipts. Try not to be smug about it." | 2 | 0 (no names, no planets) | no | "Easy, flowing attraction" in **5 of 6** reports |
| 9 | Fights | "Biggest fight trigger: Kabir triggers Aditi's temper. Classic kalesh zone. Step away from the keyboard." | 2 | 1 | "kalesh" | "Classic kalesh zone. Step away from the keyboard." in **6 of 6** |
| 10 | Fights | "Temperaments match (Gana). Fights cool down faster than Maggi cooks." | 4 | 1 | Maggi | no |
| 11 | Money | "No money-specific contact fired between your charts, so the stars stay neutral here. Keep it simple: split bills on an app; no mental maths." | 1 | 0 | no | **4 of 6** reports, word for word |
| 12 | Timing | "Next up: Aditi shifts to Moon–Mars from 22 Feb 2027 until 23 Sep 2027; Kabir shifts to Saturn–Saturn from 12 Mar 2029 until 14 Mar 2032. New chapter, new energy." | 0 | 5 (real dates) | no | structure in 6 of 6 |
| 13 | Red flag | "1. Traditional match score is low. Fix: name it early and laugh about it." | 1 | 0 | no | **3 of 6** |
| 14 | Tip | "Plan something a few months out together. Why: Aditi blesses Kabir's love life." | 1 | 1 | no | tip text in **6 of 6** |
| 15 | Verdict | "Low score, high entertainment. Possible, with patience and humour. Best part: the long game. Handle with care: red flag number one." | 2 | 0 | no | **3 of 6** |

What the table says:

- **The free one-liners are the best writing in the product** (lines 1–4). The joke half is good. The fact half is jargon
  ("debilitated", "combust") that explains nothing and that the reader cannot repeat to a friend.
- **The paid report is the weakest writing in the product.** It is `finding title + stock closing line`, and the closing lines come
  from a pool of about two per topic (`FLAVOR` in `fallback.ts`). One report contains "the charts back it up", "with receipts",
  "kalesh zone" and "new chapter, new energy"; so does the next one.
- **The most accurate content is the least readable.** Line 12 is the only one with real, personal data (dasha dates) and it is
  written like a train timetable. "Saturn–Saturn until 14 Mar 2032" is a gift of a fact ("Kabir is entering his Shani era for
  three years") delivered as a database row.
- **Hinglish is close to absent.** The style prompt allows "yaar, scene, kalesh, bas, pakka" (`writer/prompts.ts`), the templates
  use "yaar" once, "Maggi" once, "paneer" once, "Jaisalmer" once. The voice is polite international English with an Indian
  noun now and then. It does not sound like a friend from Pune.
- **Story mode repeats the report verbatim.** All 9 story slides are the same sentences as the scroll report (compare the
  `{story:*}` and section lines in the run). "Story mode + HD cards" is sold as a ₹49 feature; it is a second copy.

### 3.3 Wrong-context lines (real, from the run)

- **Ex check** (Ishaan × Tara): "plan dates that aren't on autopilot", "Plan something a few months out together."
- **Crush check, not together** (Sneha × Rohan, 36/100, band "low"): "Keep dates new; routine is the real villain here.",
  verdict "Best part: the long game."
- **Bestie check** (Meher × Zoya): "Meher is visibly charmed by Zoya.", "Why: Zoya blesses Meher's love life.", "Why: Easy, flowing
  attraction.", plus Nadi and Bhakoot doshas and a Manglik cancellation as a friendship tip. The platonic override only
  replaces the closing lines (`FLAVOR_P`), not the engine's romantic finding titles (`services/astro/app/synastry.py`).
- **Low scores get congratulated:** "Double down on what already clicks. Why: Both Manglik: the dosha cancels out." on a 36.

These are the lines that make a paying user feel the report was not written for them. One of them in a screenshot is
enough to kill a share.

### 3.4 Where the good writing actually lives

`lib/features/roastCopy.ts` (Rashi Roast): 12 signs × 3 heat levels × 4 lines, plus Moon and nakshatra lines. Samples [code]:
"Leaves you on read but posts from Goa." · "You don't hold grudges, you hold them in a fixed deposit with interest." ·
"Stubborn like a 2G connection in a basement." · "Moon in Vrishabha: comfort is the love language. Comfort and paneer." ·
"Bharani star: carries every responsibility and every grudge, with equal energy." These are funnier, more Indian and more
quotable than anything in the ₹49 report, and they sit in a side product behind a separate form.

**So for AstroApocalypse:** write for pairs, not for placements. The marketing sample ("Karka moon says 'I'm fine.' Simha moon hears
'please perform.'") is the format people share: *two named things colliding*. Build the line library on pair facts the engine
already has (yoni × yoni, gana × gana, Moon element × Moon element, dasha × dasha), translate every jargon fact in the same
breath, make relationship type select the whole line set and not just the closer, and delete any section with nothing to
say (a "Money" section that says nothing fired, four times out of six, should not render).

---

## 4. Share-worthiness of every output

| Output | What it is | Would a 19-year-old post it? | Why not |
|---|---|---|---|
| Unpaid share card [shot `cards/unpaid_square.png`] | Mascot, "Riya × Arjun", "Taurus · Mesha moon × Scorpio · Dhanu moon", "7?/100", "The other digit is locked. The drama isn't." + QR | No | It is an ad with my name on it. No roast, no verdict, no label. A half-hidden number is not a flex or a joke. |
| Paid story card [shot `cards/paid_story.png`] | Same layout, "62/100", "Solid middle: works if you both put in the effort. Best part: the chemistry. Handle with care: how your moods land on each other." | Rarely | "Solid middle" is not a caption. A relationship score is also risky to post: 62 with your partner invites questions, 36 with your crush is humiliating. Card text is rendered in a default sans, not the brand face (`api/card/[id]/route.tsx` uses `fontFamily: "sans-serif"`). |
| WhatsApp share | Text only: "Our kundli score starts with a 6… Kindly check yours before you text back: {link}" (`components/check/Share.tsx`) | Maybe once, to the partner | No image attached. The link preview is generic (finding 7.1). |
| QR code on the card | Points to `/c/{id}` | – | A QR inside an Instagram story cannot be scanned by the person holding the phone. Dead pixels. |
| Free roast line | One sentence per person | **Yes, this is the only shareable atom** | There is no card for it. The user has to screenshot a dark UI panel with chips and a lock bar around it. |
| Full report | 8 sections, 6,765 px | No | Too long, too private, too generic. |
| Story mode | 9 tap-through slides | No | Web-only overlay, cannot be exported as video or images; content duplicates the report. |
| Rashi Roast result [shot `roast_zjkXFyZW_m_full.png`] | "You call it 'grounded'. Everyone else calls it 'won't move'." + archetype title "The Fully Unbudging Snack Guardian" + 5 numbered lines | **Yes. Best share object in the product.** | The archetype title and 4 of the 5 lines are behind ₹29. The free version is one quote. |
| Squad roles | "The Glue", "Drama Starter", "Planner", "Chaos Agent" | **Yes**, group chats love role assignment | Needs 3 people to each complete a form before anything shows, capped at exactly 3 (`SQUAD_MAX = 3`), ₹69. |
| Daily Kalesh | Meter ("Zen Mode / Mild Masala / Spicy Kalesh / Full Daily Soap") + "lucky chai" + who to avoid | Sometimes | Good format, but it is keyed to Moon rashi only, so 1 in 12 people get the same card. |
| Kalesh Decoder | "Moon × Moon clash. Your Moon (Virgo) is in a 6/8 position from Bae's Moon (Aries)…" | No | About a real fight; private by nature. Jargon-first. |
| Last Orbit / Kalesh Quest | Game score cards | No | Generic arcade score, unrelated to the user's chart or relationships. `/leaderboard` is empty with no empty-state text [live]. |

The pattern: **the shareable things are identity labels and group roles; the product leads with a private two-person score.**
People post "this is so me" and "this is so us (as a group)". They do not post an audit of their relationship.

**So for AstroApocalypse:** the default output of every flow should be one bold 9:16 card whose headline is a label or a pair line,
not a number: "Rakshasa × Deva. One starts the fight, one writes the apology." The score becomes a small detail on it. Make
the free card complete and beautiful (it is the ad), and charge for depth.

---

## 5. What to cut, what to keep

### Cut or park (clutter)

1. **Last Orbit** (`/orbit`, `/orbit/boards`, `/orbit/codex`, `/orbit/duel`, 8 API routes, missions, cosmetics, a codex). A tap-arcade
   game with its own economy, unrelated to astrology output. It is in the top nav. Nobody arrives for it and it dilutes the
   one thing the site is for.
2. **Kalesh Quest + `/leaderboard`.** Second game. The leaderboard page is empty and has no empty state [live]. The primary button
   label truncates on mobile: "Play today's ranked r…" [shot `quest_m_top.png`].
3. **Karma Coins, streak freezes, badges, progress panel** (`lib/engagement/coins.ts`, `progress.ts`). Retention scaffolding for an
   audience that does not exist yet (86 checks in the 7 days before the QA run, `docs/qa-report.md` M9).
4. **The ₹29 "Single Scan" tier inside the pair paywall.** It answers "roast my own chart" on a screen where the user asked "are we
   compatible". It splits the decision and anchors the price down. Sell it on the solo flow only.
5. **Half the landing page:** the duplicate FAQ, the desktop comparison table, the people stepper, the three "maths" cards.
   Keep one line of proof and a link to `/how-we-calculate`.
6. **Exit-intent modal and the mid-read "Save this forever" sign-in sheet.** Both interrupt. Offer save at the end.
7. **The QR code on share cards** and the "Hide names on share cards" toggle in the form (ask at share time).
8. **"Money together" and any report section with no finding.** Render nothing, not filler.
9. **Kalesh Decoder as a separate 9-field product.** Fold its one good idea (what is clashing today) into the pair result as a
   "today's weather between you two" strip, since the pair's charts are already known.

### Hidden gems (promote)

1. **Archetype names** (`lib/engagement/archetype.ts`): "Rahu-Rizz Receipt Keeper", "Shani-Shift Spreadsheet Saint", "Moon-Moody
   Comfort Captain", with an honest rarity tier (Common/Rare/Epic/Mythic from real probabilities, e.g. Mythic = 1 in 144).
   Today it only appears inside a progress panel and behind the ₹29 roast pack. This is the collectible identity label the
   whole product is missing.
2. **Rashi Roast line bank** (`lib/features/roastCopy.ts`) with Mild/Medium/Spicy heat. The heat dial is a great interaction
   and the copy is the best on the site.
3. **Challenge link `/c/[id]`** ("Riya wants to check your kundli", friend enters only their own details). This is the viral loop
   and the fix for "I don't know my crush's birth city". It should be the main way a second person is added.
4. **Squad roles** from real chart rules (`services/astro/app/extra.py` `role_scores`): Glue, Drama Starter, Peacemaker, Planner,
   Chaos Agent. Should be free, link-joinable and open to 4–6 people (the engine already supports 3–6; the web caps at 3).
5. **Daily Kalesh meter + "lucky chai"** (`lib/engagement/forecast.ts`): "Kashmiri noon chai (pink, iconic)". Charming, Indian,
   and the only daily reason to return. Needs to be personal to the nakshatra, not just 12 rashis.
6. **The honesty itself:** real ephemeris, cited facts, no fake counters. Keep it, but show it (a visible chart, real degrees
   animating) instead of saying it. v3's `ComputeLog` and `ZodiacWheel` ideas are the right instinct for this.

On the parked **v3 "Instrument"** branch: its diagnosis ("looks AI") is right and its motion ideas (wheel with real positions,
split-flap score, compute log) are worth keeping. But a paper-and-ink Swiss-timetable look with no mascot, no emoji, mono
labels like `§ 01 — THE MATHS` and a fully redacted score is aimed at design-literate adults. It makes the product more
serious at the moment it needs to be more fun, and it does not touch the real problem (thin, unshareable output). I would
take the instrument components and not the austerity.

---

## 6. True, funny facts the engine computes that the UI never surfaces

All of these are already in the `/v2/match` or `/v2/chart` response or one function call away. None needs new astrology.

| # | Fact | Why it is a great label | Code | Shown today? |
|---|---|---|---|---|
| 1 | **Yoni animal** per person (Horse, Elephant, Sheep, Serpent, Dog, Cat, Rat, Cow, Buffalo, Tiger, Deer, Monkey, Mongoose, Lion) | A spirit animal with a 2,000-year pedigree. "I'm a Mongoose, he's a Serpent" writes its own joke: they are classical enemies (score 0). | `services/astro/app/match.py:57` `YONI_NAMES`, `YONI_BY_NAK`, enemy pairs in `YONI_TABLE` | No. The report shows "Physical instincts (Yoni) 1/4" and a chip "yoni koota 1.0/4" [shot]. The animals are in `details` (`match.py:160`) and reach the writer only as hidden evidence. |
| 2 | **Gana**: Deva / Manushya / Rakshasa | Three-way identity split, instantly meme-able ("certified Rakshasa"). The site's own marketing uses it: "one deva, one manushya, one pure rakshasa energy". | `match.py:92` `GANA_NAMES`, `GANA_BY_NAK` | No. Shown as "Temperament (Gana) 5.5/6". |
| 3 | **Vashya class**: Chatushpada (quadruped), Manava (human), Jalachara (water), Vanachara (wild), Keeta (insect) | "Astrologically an insect" is a roast by itself (every Scorpio Moon). | `match.py:21`, `vashya_class()` | No. Shown as "Who leads (Vashya) 1/2". |
| 4 | **Tara**: Janma, Sampat, Vipat, Kshema, Pratyari, Sadhaka, Vadha, Mitra, Ati-Mitra, computed in both directions | "You are her Mitra (friend) star, she is your Vipat (danger) star." Asymmetry is funny. | `match.py:53`, `guna_milan()` `t_ab`/`t_ba` | No. |
| 5 | **Current mahadasha / antardasha with end dates** | "Era" language is native to Gen Z: "in my Rahu era until 2035". Real, personal, time-bound, and it changes, so there is a reason to return. | `services/astro/app/chart2.py:177` `mahadashas`, `:196` `current_dasha` | Paid only, as "Riya is in a Ketu–Mars period until 4 May 2027" [shot]. Never as a label, never free. |
| 6 | **Dasha balance at birth** (which planet's period you were born into, % elapsed) | "Born 83% through Saturn. Arrived tired." | `chart2.py:151` `dasha_balance` | No. |
| 7 | **Nakshatra lord** and **pada** | Drives the archetype prefix; pada gives 108 types instead of 27, so far fewer duplicate results among friends. | `chart2.py:390` | Lord only inside the archetype; pada never. |
| 8 | **Manglik, with cancellations and the reason** (from lagna, Moon and Venus separately) | The single most asked kundli question in India. "Manglik, but cancelled by Jupiter" is a relief story with a twist. | `chart2.py:338` `manglik` | Paid only, one flat sentence: "Manglik check: Riya is Manglik; Arjun is not Manglik. Mars just likes a little drama." |
| 9 | **Yogas**: Gajakesari, Budhaditya, Chandra-Mangal, the five Mahapurusha yogas, Neecha Bhanga ("comeback arc"), Kemadruma ("lone wolf"), Adhi | Achievement badges with Sanskrit names. In my run 12 people held 30 yogas between them. | `chart2.py:241` `yogas` | Only when the single free roast line happens to pick one; listed in the paid Single Scan. No badge wall. |
| 10 | **Vargottama planets** (same sign in D1 and D9) | "Your Mars is double-confirmed." | `chart2.py:417` | Writer evidence only. |
| 11 | **Dignity of every planet** (exalted, own, moolatrikona, debilitated, friend/enemy sign) | A "planet power ranking" tier list (S-tier to F-tier) is a native meme format. Ananya in my run has four exalted planets; nobody told her. | `chart2.py:111` `dignity` | Paid Single Scan only ("Planet power ranking"), as prose. |
| 12 | **Combust and retrograde-at-birth planets** | "Born during Mercury retrograde" is already a mainstream flex. | `chart2.py:138`; `engine.py` retrograde flag | Sometimes in the free roast line; never a badge. |
| 13 | **House lords** and planets by house (birth time known) | "Your 7th lord sits in your 12th: falls for people in other cities." | `chart2.py:399` `house_lords` | **Never referenced by the web app at all** (no match for `house_lords` in `apps/web/src`). |
| 14 | **Chemistry index** 0–100, a second number built from all synastry findings, separate from Guna Milan | Lets you say "family-approved score 28, actual chemistry 81", which is the whole premise of a modern-vs-traditional app. | `services/astro/app/synastry.py:434` `chemistry_index` | Passed to the AI prompt header only (`lib/writer/index.ts:121`); the user never sees it. |
| 15 | **House overlays** (where their Venus/Mars/Saturn/Rahu lands in your chart) | "His Saturn sits on your Moon: he is the reason you feel judged." Directional and specific. | `synastry.py:142` `overlays` | Paid, as abstract titles ("Riya can feel critical or heavy to Arjun") with the placement hidden in a chip. |
| 16 | **Dosha cancellations with reasons** and the **adjusted total** (+8 Nadi, +7 Bhakoot when cancelled) | "Dosha found, then cancelled" is a plot twist; the adjusted score rescues low scores honestly. | `synastry.py:64` `dosha_cancellations` | Text only in "Doshas explained"; the adjusted total is never shown. |
| 17 | **Dasha overlap** of the pair (both heavy, both supportive, Venus period active) | "You are both in your villain era at the same time." | `synastry.py:355` `dasha_overlap` | Paid, as "Both of you are in heavy life phases." |
| 18 | **Sade Sati, Ashtama Shani, Kantaka Shani, Chandrashtama** from live transits | Sade Sati is the best-known scary word in Indian astrology; "are you in Sade Sati?" is a standalone viral check. | `apps/web/src/lib/engagement/forecast.ts:54–59` (rule lives in web code, fed by `services/astro/app/engage.py`) | Only as one of several factor lines in the daily forecast; no dates, no card. |
| 19 | **Squad role scores** (drama, peace, planner, chaos) for any single chart, and the group's **dominant Moon element** | A solo user can be told "you are 4/5 Chaos Agent" without a squad. | `services/astro/app/extra.py:146` `role_scores`, `:208` | Squad only, paid. |
| 20 | **Moon sign uncertainty** when birth time is unknown (did the Moon change sign that day?) | Honest and usable: "you are either a Mesha or Vrishabha Moon: pick the roast that hurts more." | `engine.py` `moon_uncertain` | Shown only as "Time unknown — score may shift ±2". |

Two cautions when surfacing these. **Varna must stay hidden** (it is caste-labelled; `kootaDetail` already blocks it). **Nadi labels**
(Vata/Pitta/Kapha) are health-flavoured and are also blocked; keep that. "Rakshasa" should be framed as playful temperament,
never as a moral judgement, and yoni must be presented as the nakshatra's animal symbol only.

**So for AstroApocalypse:** build a free "cosmic ID card" from one DOB: Moon nakshatra + pada, yoni animal, gana, current era
(mahadasha lord + end year), one top yoga badge, archetype name and rarity. That is seven true, personal, repeatable labels
where today there are two chips. For pairs, lead with animal × animal and gana × gana, and show both numbers: the
traditional 36-point score and the chemistry index.

---

## 7. Technical blockers to virality

**7.1 Every shared link has the same preview.** [code] Share buttons send `/c/{id}`. `app/c/[id]/page.tsx` has static metadata
("You've been challenged | AstroApocalypse") and **no per-check image**, so it inherits the site-wide `opengraph-image.png`
(mascot + headline). A comment in `app/check/[id]/page.tsx` says "Share previews use /c/[id], which has the card OG image";
that is not true in the code. Only the legacy `/s/[id]` route sets `/api/card/{id}` as its OG image, and nothing links to it.
On WhatsApp, the main Indian share surface, Riya's challenge and a stranger's challenge look identical.
**So for AstroApocalypse:** `generateMetadata` on `/c/[id]` with a 1200×630 personal image and a title like "Riya (Rahu-Rizz Tiger)
wants to check your kundli".

**7.2 The canonical domain may not be serving the site.** [live + unverified] The live HTML on `astroapocalypse.vercel.app` declares
`og:url`, `canonical` and `og:image` on `https://astroapocalypse.com/…`. Fetching `https://astroapocalypse.com/`, `/check` and
`/opengraph-image.png` from here returned an empty page with only a viewport meta tag, not the app and not an image.
A text fetcher can be wrong about a JS-only or bot-walled page, so a human should open the domain on a phone. If it is
parked or mis-pointed, every link preview image is broken today, and the QR codes and printed URLs on share cards
(`SITE` in `api/card/[id]/route.tsx`) point at a dead site.
**So for AstroApocalypse:** confirm DNS for the apex domain before any launch push; derive `SITE` from the request host in
preview environments.

**7.3 No `robots.txt`, no `sitemap.xml`, no structured data, almost nothing indexable.** [code + live] There is no `robots.ts` or
`sitemap.ts` in `apps/web/src/app`; both URLs failed to fetch live. No JSON-LD on the home page. Every result page is
`noindex` (correct), and the indexable set is the landing page, 4 product forms and legal pages. The engine could
generate hundreds of evergreen pages people really search for ("Rohini nakshatra yoni", "Tiger yoni compatibility",
"Rakshasa gana meaning", "Mesha Moon and Tula Moon compatibility", "what is Rahu mahadasha") and there are none.
**So for AstroApocalypse:** programmatic pages for 27 nakshatras, 14 yonis, 3 ganas, 9 dasha lords and 78 Moon-sign pairs, each
with a roast and a "check yours" input. This is the only free acquisition channel that compounds.

**7.4 Latency and capacity will fail on a viral day.** [code + `docs/qa-report.md`]
- The free result waits up to **4.5 s** for AI copy, and paid reports can take up to **22 s** (`REPORT_DEADLINE_MS`).
- AI capacity is 8 requests/min and 230/day on the default free tier (3.1).
- Rate limits are in-memory per instance; the QA report itself says to move them to Redis before scaling.
- Local load test: throughput flattens near 45 full iterations/s with a pg pool of 5 and a single engine worker; `create` p50 rose
  from 22 ms unloaded to 2.1 s at 200 virtual users.
- First-load JS is 195–240 KB against the PRD's own 120–150 KB budget. LCP is fine in emulation (1.06 s on throttled 4G) but
  was never measured on a real low-end Android.
**So for AstroApocalypse:** make the first result fully deterministic and instant (templates + computed labels, no model call in
the request path), render AI polish later if at all, and load-test the hosted stack at 100 checks/s before spending on reach.

**7.5 WhatsApp share is text-only, Instagram share is a file hand-off.** [code `components/check/Share.tsx`] WhatsApp gets
`wa.me/?text=…` with no image; its quality depends entirely on the OG preview (7.1, 7.2). "Instagram story" uses the Web Share
API with a PNG, falling back to a download and "Post it from your gallery". Web cannot deep-link into Stories, so this is the
platform's limit, but there is no caption-copy step, no pre-made sticker text and no short handle on the card.
**So for AstroApocalypse:** put a 3-word memorable URL and handle on the card instead of a QR, copy a ready caption to the
clipboard on share, and offer a "send to the group" WhatsApp message that names the friend ("Kabir, you're a Mongoose.
Proof:").

**7.6 Deep links work but land cold.** `/c/{id}` shows two chips of the sharer (Western Sun sign, Moon rashi) and then a full form
[shot `m390-21-challenge.png`]. The challenged friend sees nothing about themselves or the sharer worth reacting to before
being asked for their birth details. Challenge links also die after 30 days ("This challenge expired") because the sharer's
inputs are purged, which is correct for privacy and means shares have a shelf life.
**So for AstroApocalypse:** show the sharer's full ID card on the challenge page ("Riya is a Deva-gana Deer in her Venus era.
What are you?") and store the derived chart, not the raw birth input, so the link can outlive the purge.

**7.7 Analytics exist but there is no way to see the funnel.** [code] Events go by `sendBeacon` to `/api/event` and into Postgres,
with UTM capture, session id and an `ab_variant` field (always "a"). No third-party analytics script is present [live]. That is
a good privacy posture. But there is no dashboard, no funnel query, no share→visit→check attribution (the WhatsApp link
carries no source tag, and `referrer_type` is the only hint), and the only admin endpoint is AI usage. The team cannot
currently answer "what % of free results tap Unlock" or "how many checks does one share produce" without writing SQL.
**So for AstroApocalypse:** before the redesign ships, define five numbers (visit→result, result→share, share→new visitor,
new visitor→result = K-factor, result→paid) and a single page that shows them daily. Tag every share link by channel.

**7.8 Small defects seen in passing.**
- Koota bar for "Energy type (Nadi) 8/8" renders about one-third full in `m390-16-report-full.png` [shot; may be a mid-animation capture].
- Root metadata title "check your situationship's kundli" and the home title differ; the root OG title is just "AstroApocalypse".
- `opengraph-image.png` is a static file, so the home preview can never show a live example.
- Desktop order summary un-sticks early (the one open QA failure, D28).

---

## 8. Top 10 recommendations, ranked

1. **Change the free payload from "two lines and a blurred digit" to a complete cosmic ID card** per person: nakshatra + pada, yoni
   animal, gana, current dasha era with end year, top yoga badge, archetype name and rarity. All computed already (section 6).
   This is the single change that gives the product something to share.
2. **Solo first, pair by invitation.** One DOB → card in two seconds. Then "challenge someone": they add their own details via
   `/c/[id]`. Cuts the first-payoff cost from 6 fields + checkbox to 3 inputs and removes "I don't know their birth city".
3. **Fix link previews before anything else ships:** per-check OG image and title on `/c/[id]`, and verify that
   `astroapocalypse.com` actually serves the site (7.1, 7.2). Without this, no share can spread.
4. **Rewrite the copy system around pairs and labels**, promote the `roastCopy.ts` voice to the main flow, translate every jargon
   term in-line, make relationship type select the full line set, and remove filler sections. Target at least 20 variants per
   slot so two friends never get the same sentence.
5. **Stop depending on a free-tier model in the request path.** Deterministic instant result; paid inference budget for the report or
   none. Load-test at viral volume (7.4).
6. **Lead the pair result with animal × animal and gana × gana, and show two numbers:** the 36-point traditional score and the
   chemistry index. Explain the scale; show the dosha-adjusted total. Sell depth, not a hidden digit.
7. **Cut the clutter:** park Last Orbit, Kalesh Quest, leaderboards, coins and streak freezes; remove the Single tier from the pair
   paywall; shrink the landing page to hero, one live example and the input.
8. **Make Squad free, link-joinable and 3–6 people**, with roles as the hero card. Group-chat role assignment is the most naturally
   viral output the engine has.
9. **Build the SEO surface from the engine:** robots, sitemap, and programmatic pages for nakshatras, yonis, ganas, dasha lords and
   Moon-sign pairs, each ending in the one-field check.
10. **Instrument the loop** (five funnel numbers, channel-tagged share links, one daily view) so the redesign can be judged on
    K-factor and result→share rate instead of taste. Keep v3's data-driven motion components; drop its austerity.

---

## Appendix: sources

- Live pages: https://astroapocalypse.vercel.app/ and `/check`, `/roast`, `/decode`, `/squad`, `/daily`, `/quest`, `/orbit`,
  `/leaderboard`, `/how-we-calculate`, `/cities.json` (fetched 14 Dec 2026).
- Repo: `apps/web/src/lib/writer/{fallback,facts,prompts,index,ai,report}.ts`, `lib/check-view.ts`, `lib/pricing.ts`,
  `lib/analytics.ts`, `lib/features/{roastCopy,decodeCopy,squad}.ts`, `lib/engagement/{archetype,forecast}.ts`,
  `components/check/{CheckFlow,Share}.tsx`, `components/home/data.ts`, `app/layout.tsx`, `app/page.tsx`, `app/c/[id]/page.tsx`,
  `app/check/[id]/page.tsx`, `app/s/[id]/page.tsx`, `app/api/card/[id]/route.tsx`;
  `services/astro/app/{engine,match,chart2,synastry,extra,engage,main}.py`.
- Docs: `docs/engine-v2.md`, `docs/qa-report.md`, `docs/ux-research.md`, `docs/rebuild-contracts.md`,
  `docs/design-v3.md` on branch `v3-instrument-wip`.
- Screenshots: `/tmp/lime_shots/*.png`, `/tmp/lime_shots/cards/*.png`, `/tmp/lime_shots/e2e/*.png`.
- Generated lines: `/tmp/audit/gen/` (inputs in `gen.py`; rerun with `cd apps/web && npx tsx /tmp/audit/gen/run.ts`).
- No external market sources were used; this document is a first-party audit. Thin-evidence points are marked in place
  (score distribution from 6 pairs, the apex-domain check, "kalesh" regional reach, the Nadi bar).
