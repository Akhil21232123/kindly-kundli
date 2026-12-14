# 03 · Competitor and market teardown (R3)

Researched 14 Dec 2026. About 29 web searches and 60 page reads. The shared search budget ran out before I could
run four planned checks, so these are **not covered or thin**, and are marked where they matter:
Google Trends curves, Clickastro's price list (site refused the fetch), Play Store review text for Astrotalk
(App Store page refused the fetch), and named Indian astro meme pages with follower counts.

**Read this first about source quality.** Most Indian astro numbers come from company press releases
(AstroSage, InstaAstro, Astro247, Astroyogi's "survey" of its own users). Filings-based numbers (Astrotalk via
Entrackr) are solid. Traffic and keyword numbers are Semrush estimates, not measured. Each claim below names its source.

---

## 1. The one-paragraph picture

Indian astrology online is a **per-minute anxiety-consultation business**, not a content business. Astrotalk makes
91% of revenue from consultations and spends 45% of revenue on ads. AstroSage owns the free kundli tools and Google.
A 2026 wave of AI-astrologer apps is driving a download boom. Western apps (Co-Star, The Pattern) own the
"beautiful, shareable, friend-graph" position but use Western tropical astrology, charge ₹399–999 a month and have no
India presence. **Nobody combines real Vedic maths + Gen Z humour + a one-time UPI micro-price + a shareable result.**
The only product I found attempting the roast idea is a one-night side project with 5 Product Hunt upvotes.

---

## 2. Indian incumbents

### 2.1 Astrotalk — the giant, and the business model to stay away from

| | |
|---|---|
| Target user | 25–34 with marriage worries; diaspora. Founder says most consultation customers come with marriage concerns ([Open](https://openthemagazine.com/business/astrotalks-1823-crore-question-what-are-people-really-paying-for)) |
| Hook | "First Chat Free" in the header of every page; celebrity ads |
| Onboarding | Phone number sign-up → free first chat (one per phone + device) → wallet recharge → per-minute timer ([Astrotalk blog](https://astrotalk.com/astrology-blog/is-astrotalk-free-a-complete-guide/)) |
| Free | Kundli, kundli matching, horoscopes, calculators, first chat and first call |
| Paid | Per-minute chat/call from a prepaid wallet. Astrologers on the matching page list at ₹45–57/min ([Astrotalk matchmaking](https://astrotalk.com/matchmaking)). Reports, store (rudraksha, gemstones) |
| Share features | None on the matching tool |
| Numbers | FY26 revenue ₹1,823 cr (+55%), profit ₹222 cr, ad spend ₹823 cr ([Entrackr, from filings](https://entrackr.com/fintrackr/astrotalks-profit-jumps-10x-to-rs-222-cr-in-fy26-overseas-biz-grows-26x-12761666)). Overseas is 34% of revenue. Web: ~2.25M visits in Nov 2026, only 45% from India ([Semrush](https://www.semrush.com/website/astrotalk.com/overview/)). Unicorn at $1B via ESOP buyback ([Inc42](https://inc42.com/buzz/jio-platforms-launches-jioastro-to-take-on-astrotalk-in-indias-booming-astrology-market/)) |

- **Repeat spend is the whole business.** The CEO says "more than 82 percent of our revenue comes from existing customers" ([Open](https://openthemagazine.com/business/astrotalks-1823-crore-question-what-are-people-really-paying-for)).
- **What users complain about.** Trustpilot has pulled Astrotalk's score for a guidelines breach and says it removed fake reviews; of 310 reviews, 56% are one-star. Themes: replies that look like undisclosed AI, refund refusals, repeat charges ([Trustpilot](https://nz.trustpilot.com/review/astrotalk.com)). A reported feature on a dozen-plus young users describes sliding from the free chat into habitual recharges, with one user naming "a dependency on certainty" ([The Revealer, Apr 2026](https://therevealer.org/why-young-indians-are-turning-to-astrology-apps-for-answers/)).
- **What it does brilliantly.** Removes the first-payment barrier completely (free first chat), then makes the next payment tiny and instant (wallet top-up while the timer is running).
- **Unverified:** a GrowthX student project puts day-30 retention at 8% and an average session at about 18 minutes for ₹350 ([GrowthX](https://growthx.club/proof-of-work/consumer-services/astrotalk/monetization-project-----astrotalk|685c142bc580e3058feaab3a)). Treat as a guess, not data. Inc42 also says the app was delisted from Apple's App Store on 4 Nov 2026; I could not find the reason.

**So for AstroApocalypse:** do not build a wallet or a timer. Position openly against it: one fixed price shown before
you tap, no recharge, no astrologer, no remedies shop. Put a line on the paywall such as "₹49 once. No wallet. No
per-minute meter." That sentence is a competitive claim Astrotalk cannot copy.

### 2.2 AstroSage — owns the free tool and Google

| | |
|---|---|
| Target user | Everyone who wants a free kundli; skews traditional and family-led |
| Hook | Free, complete kundli and matching with no login |
| Onboarding | Form labelled Boy / Girl: name, date, time (hour, minute, second), place → instant result ([AstroSage matching](https://www.astrosage.com/freechart/matchmaking.asp)) |
| Free | Full 36-point matching |
| Paid | ₹299 yearly horoscope, 250-page Brihat Kundli, gemstones, AI astrologer chat |
| Share features | None |
| Numbers | 80M+ downloads, 1.5M daily users, AI margins near 90% (company PR, [Lokmat](https://www.lokmattimes.com/business/astrosage-ai-ai-at-scale-80-million-downloads-90-percent-margins-growing-20-percent-monthly/amp)). Jan–Nov 2026 revenue ₹178 cr, of which AI astrologers ₹91 cr, up from ₹10.9 cr ([CXOToday, PR](https://cxotoday.com/media-coverage/astrosages-rahasya-veda-becomes-first-ai-astrologer-to-cross-1-million-followers-generates-over-₹60-crore-in-revenue/)). Web: 9.03M visits in Nov 2026, 76% India ([Semrush](https://www.semrush.com/website/astrosage.com/overview/)) |

- **Brilliant:** total SEO ownership (section 7) and proof that Indians will pay an AI for astrology at scale. One AI persona, "Rahasya Veda", took over ₹60 cr in 11 months.
- **Weak:** the page is a 2005-era form with banner ads, a popup, and a gemstone shop. The result is a table. Nothing about it is something a 20-year-old would screenshot.

**So for AstroApocalypse:** never compete on "free 36-point table"; AstroSage gives that away. The free tier must give
something AstroSage cannot: a funny, personal, screenshot-shaped verdict. Keep the full koota table inside the paid
report as proof of real maths, and link to "check our maths against any kundli site" for trust.

### 2.3 InstaAstro

- **Model:** Astrotalk clone with pujas and commerce. "First Consultation at ₹1" popups, celebrity banners.
- **Price anchor:** written **Kundli Matching Report starts at ₹1,100**, app only ([InstaAstro shop](https://instaastro.com/shop/fortune-reports/kundli-matching-report/)).
- **Numbers:** revenue ₹52 cr (FY25) → ₹111.26 cr (FY26); $12M Series A; claims 12M registered users ([Open](https://openthemagazine.com/business/kundli-meets-code-instaastros-12-million-bet-on-ai-reading-the-customer)).
- **AI use:** sentiment analysis of the customer's emotional state before the astrologer replies (same source). That is the opposite of our stance.

**So for AstroApocalypse:** ₹1,100 is the real market anchor for a matching report. Show it honestly on the paywall
as a comparison ("a matching report elsewhere starts at ₹1,100") only if we keep the source link and date in the repo,
so it is a true price comparison and not a fake strike-through.

### 2.4 Astroyogi

- **Model:** per-minute consults at ₹12–60/min, with strike-through "FlatDeal" pricing ([Astroyogi](https://www.astroyogi.com/blog/kundli-matching.aspx)). Free matching form, again Boy / Girl tabs.
- **Spend mix:** 60% performance ads, 30% content and influencers, 10% PR ([BestMediaInfo, Mar 2025](https://bestmediainfo.com/special/in-depth/horoscopes-hashtags-and-high-engagement-indias-astro-app-boom-shine-on-social-media-8776408)).
- **Web:** 2.82M visits in Oct 2026 ([Semrush](https://www.semrush.com/website/astroyogi.com/overview/)).
- **Best contribution:** its Gen Z data (section 6).

**So for AstroApocalypse:** every incumbent form says "Boy" and "Girl". Ours says "You" and "Them" and works for
friends, crushes, exes and same-sex pairs. That is a visible difference on the first screen.

### 2.5 Clickastro

- **Model:** downloadable PDF reports, no live chat ([The Quint BrandStudio, partner content](https://www.thequint.com/brandstudio/top-best-astrology-apps-india-2026)).
- **Complaints:** Trustpilot 1.8/5 from only 30 reviews. Recurring words: generic, "copy paste" between two people, pressure to buy pujas ([Trustpilot](https://ca.trustpilot.com/review/clickastro.com)). Small sample.
- **Not covered:** current ₹ price of its matching report and its revenue.

**So for AstroApocalypse:** "identical report for two different people" is the top complaint about paid reports.
Every paid screen should quote at least three facts unique to this pair (exact degrees, the nakshatra pair, the
current dasha lords) so a user can see it is theirs.

---

## 3. Western "design-led" apps

| App | Hook | Free | Paid (India App Store where found) | Complaints | Brilliant at |
|---|---|---|---|---|---|
| **Co-Star** | Blunt daily push line; add friends | Daily horoscope, friend compatibility | Pro ₹999/mo; 5 questions ₹299; Crush Report ₹499; Eros ₹619; Advanced Chart ₹999 ([App Store IN](https://apps.apple.com/in/app/id1264782561)) | Paywall creep, more upsell pushes ([Unstar](https://unstar.app/vi/blog/co-star-sanctuary-pattern-nebula-stellium-astrology-apps-ranked-2026), a competitor's blog); one young user found readings distressing | Voice. A one-line notification people screenshot. Friend graph |
| **The Pattern** | Eerily specific personality text; "Bonds" | Viewing a Bond with anyone | Go Deeper+ ₹399/mo, ₹2,999/yr; profile slots ₹999 ([App Store IN](https://apps.apple.com/in/app/the-pattern/id1071085727)) | Cancel loops, repetitive text | No astrology jargon at all. The bond is the product |
| **Nebula** | Quiz funnel → trial | Little | 3-day trial then about $9.99 a week (user reports) | Scam accusations, refund refusals, hidden renewal ([Wikipedia](https://en.wikipedia.org/wiki/Nebula_(spiritual_guidance))) | Paid-ad quiz funnels. Also the clearest dark-pattern warning |
| **Hint** | Quiz incl. relationship status | None described | $1 for 7 days → $29.99/mo ([Film Threat, likely sponsored](https://filmthreat.com/features/hint-app-review-features-astrologers-pricing-and-is-it-worth-it/)) | Surprise subscription charges | Compatibility for partner, friend or family |
| **CHANI** | Trusted human author | Free tier | $11.99/mo, $107.99/yr | Few | Trust and warmth: 4.9 stars, about $14M a year by Inc's estimate, no VC ([Foundry](https://www.builtbyfoundry.io/blog/chani-nicholas-chani-astrology-app)) |
| **Sanctuary** | Live human readers | Daily content | Subscription + per-minute chat | Billing starts in the queue; long waits (Unstar) | Thin evidence; skip |

Two 2025–26 events matter more than the table:

1. **Co-Star was bought by Midjourney in July 2026.** Its CEO claims reach of "35 percent of young people in the US" ([Engadget](https://www.engadget.com/2222797/midjourney-is-buying-horoscope-app-co-star/)). The same article cites Gallup: Gen Z excitement about AI fell to 22% and anger rose to 31% (US data).
2. **Starla went viral on TikTok in June 2025** with one gimmick, an AI drawing of your soulmate. About 2.2M users and $2.5M in five weeks, a peak day over 100K downloads, then daily downloads fell about 80% within a month. Appfigures' verdict: "virality doesn't mean stickiness" ([Appfigures](https://appfigures.com/resources/insights/20250711?f=1)).

**So for AstroApocalypse:**
- Copy Co-Star's *unit of sharing*: one short, brutal, personal line, set as an image. That is the roast card.
- Copy The Pattern's *no-jargon* rule on free screens; keep Sanskrit terms for the paid "show me the maths" layer.
- Do the opposite of Nebula and Hint: no trial, no subscription, no stored card. One-time UPI is both the legal-safe choice and a selling point.
- Starla is the realistic best case for a viral spike. Plan what a user does on day 2 (Daily Kalesh, adding a second person, squad) before chasing the spike.
- Do not lead with "AI" in the brand. Lead with "real maths, written funny". The 2026 mood among young users is turning against AI branding (US evidence only; no Indian survey found).

---

## 4. Indian Gen Z and AI-first entrants (2025–26)

| Product | What it is | Evidence of traction | Read |
|---|---|---|---|
| **Kundli Bhagya** | AI Hinglish roast from birth details; sections like "Your Villain Era"; paywall around ₹101 | 5 points on Product Hunt; built in one night with Lovable, Claude API, Razorpay ([Product Hunt](https://www.producthunt.com/posts/kundli-bhagya)) | **Closest concept to ours. No traction.** Proves the idea is trivially copyable; the roast alone is not a moat |
| **Astro247** | AI chat/voice astrologer | Claims 3M users, team of 5, bootstrapped (paid PR, [Tribune](https://www.tribuneindia.com/news/business/astro247-emerges-as-indias-leading-consumer-ai-platform/)) | Chatbot, not social |
| **Astro99, Reva, Tarot99, AstroLokal** | New AI astro apps | Astro99 was #3 by India downloads Jan–Nov 2026; Astro99 and Reva drove 37% and 18% of Q3 growth ([Sensor Tower](https://sensortower.com/blog/india-astrology-app-market-2026)) | Owners and pricing not found. Likely paid-install driven |
| **JioAstro** | Swiss Ephemeris D1/D9, 40+ yogas, 4 languages | Surfaced 25 Nov 2026, pulled a day later; Jio called it a "demo survey" ([Inc42](https://inc42.com/buzz/jio-platforms-launches-jioastro-to-take-on-astrotalk-in-indias-booming-astrology-market/)) | If it returns free inside Jio's reach, "accurate free kundli" is fully commoditised |
| **KundliGPT** | Free matching + AI chat, 15 languages | Unknown ([site](https://kundligpt.com/calculators/kundli-matching/)) | Generic |
| **Vaya** | Calm, dark-themed matching tool → paid human reading | Unknown ([site](https://vaya.so/tools/kundli-matching)) | Best tone among Indian tools: a low score is "a cue to inspect", not a verdict |
| **Astroverse** | Kundli-score dating app, ₹299/week | 3 ratings ([App Store](https://apps.apple.com/in/app/id6752843773)) | Has caste and community filters, which our rules forbid |
| **Melooha, AstroSure.ai, MyNaksh** | Funded AI astrology | AstroSure raised $6M in 2025 (Open) | Serious-guidance positioning, not humour |

Sensor Tower's key line: five of India's top 10 astrology apps launched in 2025 or later, and five of the top 10
put AI in the title (same source).

**So for AstroApocalypse:** "AI astrologer" is already a crowded, paid-install red ocean. Our defensible parts are
the three things a weekend clone lacks: (1) verifiable maths (publish test fixtures and a "how we calculate" page),
(2) the two-person and group loop (challenge links, squad), (3) craft in design and motion. Spend the redesign
budget on (2) and (3).

**Instagram-native astro brands:** evidence is thin. I found format evidence but no named Indian meme page with
verified followers. What is documented: pastel infographics, reels, and ranking posts such as "Signs Ranked by How
Likely They Are to Ghost You" ([NewsMeter, Sep 2025](https://newsmeter.in/whats-new/astrology-finds-new-life-on-instagram-as-millennials-and-gen-z-use-it-for-identity-community-754657)); 111 Indian astrology apps advertise mainly on Facebook and Instagram ([BestMediaInfo](https://bestmediainfo.com/special/in-depth/horoscopes-hashtags-and-high-engagement-indias-astro-app-boom-shine-on-social-media-8776408)).
Indian zodiac content on Instagram is overwhelmingly Western sun-sign based.

**So for AstroApocalypse:** an owner task, not a build task: spend one hour on Instagram listing the top 20 Indian
zodiac meme pages by followers. Rashi and nakshatra memes ("Mool nakshatra people be like") look like open content
territory, but I could not verify that.

---

## 5. Free "guna milan calculator" sites on Google India

All of these share one template: Boy/Girl form → 36-point table → "talk to an astrologer" upsell. None has a share
feature. None is funny. None hides anything.

| Site | Free result | Upsell | Notes |
|---|---|---|---|
| AstroSage | Full table | Reports, gems, AI chat | Rank 1 (section 7) |
| Astrotalk | Score, Mangal dosha, "AI-powered matching report" | Six astrologers with Chat buttons | Long SEO article + 8 FAQs under the form |
| Astroyogi | Full report | ₹12–60/min astrologers | |
| InstaAstro | Free tool | ₹1 first consult; ₹1,100 report | |
| KundliGPT | Full koota breakdown; more behind free login | AI chat | Claims in-browser calculation |
| Vaya | Score + doshas, also name-only check | Human reading | Gentle tone |
| GrahaGuru, Satyori, Newkerala, AstroSight | Programmatic pair pages | Free tool → paid reading ($19 at Satyori) | Section 7 |

**So for AstroApocalypse:** the sealed score is genuinely new in this category; every competitor gives the number
away free. That only works if the free roast is good enough that the number feels like the punchline being withheld,
not a ransom. Test this specifically: a user who can get the same number free on AstroSage in 40 seconds must still
want *our* reveal. The paid product is therefore the reveal moment + interpretation + shareable card, not the digit.

---

## 6. Market size and behaviour

**Size (estimates disagree; use the range).**
- Redseer/BITKRAFT: India astro-tech and devotional tech $165M in FY25, projected $1.26B by FY30 ([Entrepreneur India, Dec 2026](https://india.entrepreneur.com/business-news/astro-economy-a-usd-165-mn-market-intense-competition-and-jios-arrival)).
- MarkNtel: digital astrology $390M in 2026, $2.32B by 2032 (via [Inc42](https://inc42.com/buzz/jio-platforms-launches-jioastro-to-take-on-astrotalk-in-indias-booming-astrology-market/)).
- Sanity check: Astrotalk's India revenue alone was ₹1,202 cr (about $140M) in FY26, so the higher estimates are closer.
- Downloads: India produced 67% of the world's astrology app downloads in Jan–Nov 2026. The Sensor Tower page conflicts with itself: body says over 190M, up 107%; title says 165M, up 80% ([Sensor Tower](https://sensortower.com/blog/india-astrology-app-market-2026)).

**Who the users are.**
- Sensor Tower: Astroyogi users are far more likely than average to use exam-prep app Adda247, and LinkedIn and Naukri rank high among Astrotalk users. Translation: **students and job-seekers under stress.**
- AstroSage query data, Jan–Nov 2026, about 14 crore questions: ages 14–29 asked 43% of them. Within that group: marriage 27%, career 25%, relationships 24% ([Daily Pioneer](https://dailypioneer.com/india/gen-z-asks-ai-astrologer-most-on-marriage-study-finds)). Company data, not a survey.
- Astroyogi, 2023, 5 lakh of its own users: Gen Z is over 60% of users in high-social-media cities; nearly 80% of Gen Z queries are about relationships; Gen Z is 4× likelier to want something free before paying; 39.8% prefer chat, about twice the share for calls ([Deccan Chronicle](https://deccanchronicle.com/lifestyle/gen-z-looking-for-relationships-where-astro-matches-879411), [Republic](https://www.republicworld.com/tech/apps/genz-accounts-for-60-user-base-on-astrology-apps-report)). Women about 60%.
- happn India (press release, sample size not given, Apr 2025): 51% of singles say signs matter for compatibility; 27% always check a match's sign; 49.1% have used astrology to understand themselves or a partner ([Tribune](https://www.tribuneindia.com/news/business/astro-dating-is-in-happn-reveals-51-of-indian-singles-consider-zodiac-compatibility)).
- Culture: ThePrint called kundli milan Gen Z's tool for explaining a situationship (satirical opinion piece, [Apr 2025](https://theprint.in/opinion/pov/matching-kundalis-cool-again-indias-youth-consulting-sun-moon-stars/2594828/)).
- **No independent, representative survey of Indian Gen Z and astrology was found.** Everything above is vendor data.

**Search demand (Semrush India estimates, Oct–Nov 2026, monthly).**

| Keyword | Volume | Who ranks #1 |
|---|---|---|
| aaj ka rashifal | 550,000 | (AstroSage #2) |
| love calculator name | 450,000 | Prokerala |
| kundali | 368,000–450,000 | AstroSage |
| love calculator | 368,000 | Prokerala |
| kundali matching | 301,000 | AstroSage |
| kundli | 246,000 | AstroSage |
| calculator love | 201,000 | Prokerala |
| kundli matching | 135,000 | AstroSage |

Sources: Semrush pages for [AstroSage](https://www.semrush.com/website/astrosage.com/overview/), [Astrotalk](https://www.semrush.com/website/astrotalk.com/overview/), [Prokerala](https://vi.semrush.com/website/prokerala.com/overview), [Astroyogi](https://www.semrush.com/website/astroyogi.com/overview/).
"Kundli milan" and "guna milan" exact volumes and Google Trends seasonality were **not retrieved**.

- The surprise: **"love calculator" queries (about 1M a month across three spellings) outrank "kundli matching" (about 436K across two).** Love calculators are name-based toys with no astrology at all. That is the playful, low-stakes intent closest to our user.

**So for AstroApocalypse:**
- Write for the stressed student and first-jobber, and for relationships first. That is where 80% of Gen Z astro intent sits.
- Position the product in search and in copy as **"the love calculator that does real maths"**. It borrows the larger, younger, more playful query and upgrades it.
- Free-before-paid is non-negotiable for this age group (4× more free-seeking). The current free roast → paid unlock shape is right.

---

## 7. SEO: is there an organic opportunity?

**What ranks today.**
- **Head terms are locked.** AstroSage is #1 for kundali, kundali matching, kundli, kundli matching. Astrotalk competes with a long article and FAQs under its form. A new domain will not win these in year one.
- **Nakshatra-pair long tail is weakly held.** For "Rohini and Hasta nakshatra compatibility" the results are small programmatic sites: GrahaGuru, Satyori, Newkerala, AstroSight, AnytimeAstro's blog. The GrahaGuru page is thin: a table, three strengths, a one-line remedy, and a score of 30/36 ([GrahaGuru](https://grahaguru.in/nakshatra-compatibility/rohini-hasta)). Satyori gives "4/5" and sells a $19 reading ([Satyori](https://satyori.com/jyotish/nakshatra-compatibility/rohini-hasta/)). No big brand owns it.
- **English sun-sign pairs are held by US media.** "Aries and Scorpio compatibility" returns AOL, Yahoo, Bustle, Mindbodygreen, Astrostyle, Marriage.com. Hard to win, and it is Western astrology, which our engine does not compute.
- **Celebrity pairs are held by incumbents' blogs.** "Virat Anushka kundli" returns Astroyogi, GaneshaSpeaks (five separate articles), AstroSage, GrahaGuru, The Quint. The GrahaGuru page uses real birth dates, gives no number and makes unsourced predictions ([GrahaGuru](https://grahaguru.in/blog/virat-anushka-compatibility-kundali)).

**The opening.** Ashtakoota is fully determined by each person's Moon nakshatra and Moon rashi. Nine nakshatras
straddle two rashis, giving 36 nakshatra-rashi combinations per person and 36 × 36 = 1,296 directional pair pages,
each with a true, engine-computed score and koota breakdown. Competitors' pair pages are thin text; ours can carry
real computed data plus a roast written from those facts.

**Risks.**
- Google treats mass template pages with little unique value as scaled-content abuse. Each page needs computed data that differs page to page, and the roast must differ meaningfully.
- Volume per pair is small; I could not get per-pair keyword volumes. The value is the total across 1,296 pages plus rashi pairs, and unproven.
- Real people: public birth *dates* exist, but birth times usually do not, and unsourced predictions about a named couple's marriage breach our "no marriage-outcome claims" rule. Indian courts have also been active on celebrity personality rights (from memory, not checked in this research; get legal advice before any celebrity page).

**So for AstroApocalypse:**
1. Ship `/match/[nakshatra-rashi-a]/[nakshatra-rashi-b]` as static pages generated from the FastAPI engine: score, eight kootas, one roast, and a "now try your real pair" form. Start with 1,296 pages; measure indexation before adding more.
2. Ship 144 Moon-rashi pair pages in Hinglish and Hindi titles ("Mesh aur Vrishchik ki jodi"), where US media do not compete.
3. Ship one `/love-calculator` landing page that is honest about what a name calculator is, then offers the real one.
4. Hold celebrity pages until there is legal advice. If done, date-only, clearly labelled, no predictions, no marriage claims.
5. Add a public "how we calculate" page with fixture examples. It earns links and answers the trust question.

---

## 8. White space: what none of them does

| Need of a 16–26 user | Astrotalk / InstaAstro / Astroyogi | AstroSage / calculators | Co-Star / Pattern | AI newcomers |
|---|---|---|---|---|
| Real Vedic maths | Human, unverifiable | Yes | No (Western) | Claimed |
| Funny, in their language | No | No | Dry, American | One clone, no traction |
| Result built to be shared | No | No | Yes | No |
| Works for crush, ex, friends, squad | Marriage framing, Boy/Girl | Boy/Girl | Yes | Mostly solo chat |
| Pay once, small, UPI | Wallet + timer | Mostly reports ₹299+ | ₹399–999/mo | Wallet or subscription |
| No fear, no remedies upsell | Remedies and gemstone stores | Gem shop | Yes | Mixed |
| Private by design (no real names, auto-delete) | Phone number required | Not stated | Account required | Not stated |

The empty cell is the whole row set at once. Each piece exists somewhere; the combination does not.

**So for AstroApocalypse:** the landing page should state the combination in one line, for example: "Real kundli
maths. Zero pandit. ₹49 once." Each of the three clauses is a difference from a specific competitor group.

---

## 9. Top 10 recommendations (ranked)

1. **Make the shared card the product.** One short, brutal, personal line as an image with the score sealed, sized for Instagram Stories and WhatsApp. Co-Star's growth came from exactly this unit; no Indian competitor has any share feature.
2. **Sell against the wallet.** Paywall copy: one price, once, UPI, no meter, no subscription. This is the sharpest contrast with a ₹1,823 cr incumbent and with Nebula-style traps.
3. **Replace "Boy / Girl" with "You / Them"** and offer relationship types (crush, ex, bestie, situationship, sibling). Every Indian tool is marriage-framed.
4. **Claim "the love calculator with real maths".** About 1M monthly searches sit on a toy with no maths; build the landing page and use the phrase in social copy.
5. **Build the 1,296 nakshatra-rashi pair pages** from the engine, plus 144 rashi pairs in Hinglish/Hindi. Measure indexation and clicks for 60 days before expanding.
6. **Prove the maths in public.** A "how we calculate" page, visible exact degrees in paid reports, and at least three pair-unique facts on every paid screen. This answers the "copy paste report" complaint and separates us from one-night clones.
7. **Design the day-2 reason before launch.** Starla shows a viral spike decays about 80% in a month. Daily Kalesh and "add another person" must exist at launch, not later.
8. **No fear, no remedies, ever, and say so.** State "we will never sell you a gemstone or a puja" on the result screen. It turns the legal rule into a brand promise.
9. **Do not put "AI" in the headline.** Say who wrote the joke only in the footer/FAQ ("maths by Swiss Ephemeris, jokes drafted by AI from the maths"). Honest, but not the pitch.
10. **Use ₹1,100 as a truthful anchor** next to ₹49, with the source and date recorded, and re-check it monthly so it never becomes a stale or false comparison.

---

## 10. Evidence gaps to close

- Google Trends for "kundli milan", "guna milan", "love calculator" (seasonality around wedding season and Valentine's).
- Per-pair keyword volumes for nakshatra and rashi pair queries (needs a paid keyword tool).
- Play Store one-star review mining for Astrotalk, AstroSage, InstaAstro.
- Named Indian zodiac meme pages with follower counts; who owns Astro99 and Reva and what they charge.
- An independent survey of Indian Gen Z attitudes to astrology (none found; consider running a 200-person Instagram poll ourselves).
- Clickastro and Astroyogi report prices; reason for Astrotalk's reported App Store delisting.
