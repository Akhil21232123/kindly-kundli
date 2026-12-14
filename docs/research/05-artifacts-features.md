# 05 · Shareable artifacts and feature ideas

Researcher R5, 14 Dec 2026. Scope: what gets screenshotted and posted, eight share artifacts for
AstroApocalypse, and 31 feature ideas with a launch set.

**How to read the evidence.** Each finding is tagged:

- **[sourced]**: numbers or facts from a page I read, linked.
- **[thin]**: I found no usable source. The claim is my own observation of the format and should be treated as a hypothesis.

Web search ran out part-way (shared budget), so these formats are **[thin]**: red-flag/green-flag memes,
relationship report cards, kundli-milan certificates, boarding-pass and ID-card memes, Karwa Chauth, AR
filters, TTS voice notes, Snapchat lenses. No source gave a share-rate benchmark for result cards, so the
ranking of artifacts in Part A3 is a reasoned judgement, not a measurement.

---

## A1 · Canvas sizes and safe areas (build these first)

| Surface | Canvas | What gets covered | Source |
|---|---|---|---|
| Instagram Story | 1080 × 1920 (9:16). Meta's ad spec recommends 1440 × 2560 | Meta ad guidance: keep clear ~14% top, ~35% bottom, 6% each side. On 1080 × 1920 that is about 269 px top, 672 px bottom, 65 px sides (my arithmetic). The guide applies the ad numbers to organic Stories as its own advice, not a Meta rule | [SuperProfile](https://superprofile.bio/guides/instagram-story-size) |
| Instagram "Sharing to Stories" | Background min 720 × 1280, 9:16 or 9:18; sticker 640 × 480 | Documented for native Android and iOS only, and needs a Facebook App ID. No web method is documented | [Meta docs](https://developers.facebook.com/docs/instagram-platform/sharing-to-stories) |
| WhatsApp Status | 1080 × 1920 | Roughly top 250 px and bottom 400 px sit under UI, leaving about 1080 × 1350 usable. Always compressed. Values are from practice, not Meta | [Chatarmin](https://chatarmin.com/en/blog/whats-app-image-size-guide) |
| WhatsApp chat image | 1080 × 1350 (4:5) or 1080 × 1080 fill the bubble without heavy cropping | Standard quality compresses to about 1600 px on the long side | [Chatarmin](https://chatarmin.com/en/blog/whats-app-image-size-guide) |
| WhatsApp link preview | 1200 × 630 recommended; at least 300 px wide, ratio 4:1 or less, under 600 KB; `<head>` tags within the first 300 KB of HTML | A second source says WhatsApp shows square thumbnails and recommends an extra 800 × 800 `og:image`. The two sources disagree, so ship both and test on a real phone | [Chatarmin](https://chatarmin.com/en/blog/whats-app-image-size-guide), [Nuxt SEO](https://www.nuxtseo.com/docs/og-image/guides/whatsapp) |
| Server rendering | `next/og` ImageResponse: flexbox only (no grid), 500 KB bundle limit including fonts and images, ttf/otf/woff fonts | | [Next.js docs](https://nextjs.org/docs/app/api-reference/functions/image-response) |

**So for AstroApocalypse:** design every artifact as a **1080 × 1350 "core" centred in a 1080 × 1920 canvas**.
The core holds everything that matters; the 285 px bands above and below hold only texture and a repeat of
the wordmark. One render then serves Story, WhatsApp Status and (cropped) feed and chat. Keep the URL inside
the core, above y = 1250, never in the bottom band. Export three files per artifact: 1080 × 1920,
1080 × 1350, and a 1200 × 630 plus 800 × 800 OG pair for the link.

**So for AstroApocalypse (engineering):** the 500 KB ImageResponse limit rules out several display fonts
plus a mascot PNG in one route. I did not verify how Satori shapes Devanagari conjuncts; test before
promising Hindi-script cards, and write Hinglish in Latin script on cards until then. A web page cannot
open the Instagram Story composer directly, so keep `navigator.share({files})` with a download fallback
(already decided in `docs/ux-research.md`) and make the on-screen result itself a clean 9:16 frame, because
Receiptify's own download button failed on mobile and users fell back to screenshots
([Heavy](https://heavy.com/news/2020/09/receiptify-spotify)).

---

## A2 · Format teardowns

### 1. Spotify Wrapped story cards [sourced]

- **Scale:** Wrapped 2025 passed 200 million engaged users and 500 million shares in 24 hours, with shares up 41% on 2024. Spotify counts screenshots and downloads as shares. India is named among the growth markets ([TechCrunch](https://techcrunch.com/2025/12/04/spotify-says-wrapped-2025-is-its-biggest-yet-with-200m-users-in-its-first-day)).
- **What changed:** 2024 was criticised for thin stats and an AI podcast. 2025 added about a dozen data features and shipped no consumer-facing AI experience (same source).
- **Why people share:** a Clemson researcher explains it with optimal distinctiveness theory. A card must let you belong (overlap with friends) and stand out (your odd detail) at once ([Fortune](https://fortune.com/2025/12/03/why-spotify-wrapped-marketing-genius-individuality-uniqueness-belonging-psychology/)).
- **2025 and 2026 hooks are comparison hooks:** listening age, six "clubs", a top-song quiz, and Wrapped Party for up to nine friends ([TechCrunch](https://techcrunch.com/2025/12/04/spotify-says-wrapped-2025-is-its-biggest-yet-with-200m-users-in-its-first-day), [MacRumors](https://www.macrumors.com/2025/12/03/2025-spotify-wrapped-vs-apple-music-replay/)). Wrapped 2026 added "Audio Twin" and "Sound Status" ([Beebom](https://gadgets.beebom.com/news/year-end-recaps-2026-you-can-check-right-now)).
- **Mechanics:** one big number per card, one idea per card, a named type.

**So for AstroApocalypse:** the owner's "looks AI" complaint matches the exact failure Spotify reversed in
2025. Lead every card with a computed fact (a nakshatra, a koota mark, a transit date) set in large type, and
let the AI-written joke be the caption, never the headline. Give each result one number, one type name and
one odd specific detail.

### 2. Receiptify [sourced, partly thin]

- Built by a first-year Carnegie Mellon student, launched 20 Sept 2020. It lists top tracks as line items, song length as the "amount" and a total at the bottom. The idea was borrowed from an Instagram account making album receipts ([Heavy](https://heavy.com/news/2020/09/receiptify-spotify)).
- It crashed under traffic on a free Heroku tier (same source). I found no user count.
- **[thin]** Why it works: a receipt is a ranked list wearing a costume. The costume carries the joke, so the content needs no copywriting. It is monochrome and narrow, so it stands out between photo Stories.

**So for AstroApocalypse:** an everyday-document skin makes a list of computed facts funny with no joke
writing. That lowers the risk of AI-sounding copy. Pick documents every Indian student already recognises
(marksheet, bill, scorecard).

### 3. Instafest [sourced]

- More than 5 million people generated a poster. It has three visual themes and three time ranges. It shows a "Basic Score", and users can rename the festival and hide their username and score ([TechCrunch](https://techcrunch.com/2022/11/28/instafest-app-lets-you-create-your-own-festival-lineup-from-spotify)).
- **[thin]** The poster ranks names by type size, so the hierarchy itself is the gossip.

**So for AstroApocalypse:** ship a hide-names and hide-score toggle on every artifact, plus two or three
skins. Use type size to rank people on the squad card.

### 4. Apple Music Replay [sourced, limited]

- Replay '26 launched 30 Nov 2026 with an "All Time" dashboard and a highlight reel with sharing options ([Beebom](https://gadgets.beebom.com/news/year-end-recaps-2026-you-can-check-right-now)).
- It lacks Wrapped's quiz, clubs and party mode ([MacRumors](https://www.macrumors.com/2025/12/03/2025-spotify-wrapped-vs-apple-music-replay/)). I found no share figures.

**So for AstroApocalypse:** stats alone are not the product. The parts Replay is missing are all social:
a guess, a group label, a live comparison. Build those three.

### 5. Duolingo Year in Review [sourced]

- In 2020 the top 10% of XP earners made more than half of all shares, so the team added "learner styles" to give everyone a reason to share. Adding an XP percentile in 2021 raised share rates. Sign-ups spiked after launch. No exact rates are published ([Duolingo blog](https://blog.duolingo.com/year-in-review-behind-the-scenes)).
- Localising copy and illustrations for 25 languages was their largest project each year (same source).
- Streak data, from a January 2022 post: reaching a 7-day streak goes with 3.6 times higher course completion (not shown to be causal), and allowing two streak freezes raised daily actives by 0.38% ([Duolingo blog](https://blog.duolingo.com/how-duolingo-streak-builds-habit)).

**So for AstroApocalypse:** this is the most important finding for a score product. If only high scores get
shared, most paying users have nothing to post. Every score band needs a type name that is fun to own
(a 9/36 pair gets a badge worth posting, with the real number unchanged). Add a percentile only once it can
come from real DB counts.

### 6. Swiggy and Zomato recaps [sourced]

- Swiggy's 2025 report runs on single extreme users: one Mumbai customer placed 3,196 orders (about nine a day); one order was 50 faloodas ([Swiggy](https://www.swiggy.com/corporate/press-release/how-india-swiggyd-2025-a-feast-for-the-fast-the-foodie-and-the-future/)). That page does not describe a personal shareable recap.
- Zomato's 2024 look-back sent personalised roasts of order history. One line told a user nobody wants to see their face that much, and some users were taken aback ([afaqs](https://www.afaqs.com/marketing/zomatos-new-year-wrapped-roasts-consumers-for-their-past-purchases-8588461)).

**So for AstroApocalypse:** Indian audiences already accept being roasted by an app, and the Zomato line
shows where it goes wrong: a jab at the person's face. The existing no-appearance rule is the right line.
Roast the chart placement, never the person. Use the "one absurd specific" device ("Moon in Ardra, 3 planets
in the 8th house") as the headline.

### 7. Co-Star notification screenshots [sourced]

- Daily "day at a glance" pushes were blunt and odd, unlike soft horoscopes. Users posted screenshots, which worked as free advertising, and then made fake ones ([Daily Dot](https://dailydot.com/unclick/co-star-astrology-app-push-notifications-memes)).
- Over 20 million downloads by April 2021; the Android launch had a 120,000-person waitlist ([Wikipedia](https://en.wikipedia.org/wiki/Co%E2%80%93Star)).

**So for AstroApocalypse:** the notification is itself an artifact. Write Daily Kalesh pushes to fit the
collapsed Android notification (about 40 characters of title, about 90 of body is my working limit, to be
tested) and to make sense with no context when screenshotted.

### 8. BeReal [sourced]

- Grew from 21.6 million to 73.5 million users between July and August 2022. Daily users then fell from about 15 million (Oct 2022) to about 6 million by spring 2023. Sold to Voodoo in June 2024 for a reported €500 million ([Wikipedia](https://en.wikipedia.org/wiki/BeReal)).
- Mechanic: one unpredictable daily prompt and a two-minute window.

**So for AstroApocalypse:** a single daily moment creates a spike, and the spike decays if nothing new
happens on day 30. Do not build the product on the daily forecast. Treat Daily Kalesh as a reminder channel
that feeds new scans.

### 9. Gas, tbh, NGL, Sarahah [sourced]

- Gas: 5.1 million downloads in about ten weeks, over 1 million actives, about 300,000 downloads a day in October 2022. Positive pre-written polls only. A $6.99 "God Mode" sold hints. A false trafficking rumour stalled it and Discord closed it in November 2023 ([Wikipedia](https://en.wikipedia.org/wiki/Gas_(app))).
- Its founder reports that invites sent per user fall about 20% for each year of age from 13 to 18, and says core value must appear in the first three seconds ([Lenny's Newsletter](https://www.lennysnewsletter.com/p/how-to-consistently-go-viral-nikita-bier)).
- NGL sent bot-written messages that looked human and sold $9.99 hints about them. It settled with the FTC for $5 million and is barred from offering the app to under-18s ([TechCrunch](https://techcrunch.com/2024/07/09/ftc-bans-ngl-from-offering-its-anonymous-social-app-to-minors)).
- Sarahah was pulled from both app stores in 2018 after a bullying petition with about 470,000 signatures ([Wikipedia](https://en.wikipedia.org/wiki/Sarahah)).

**So for AstroApocalypse:** pre-written positive options are the safe form of peer voting. Paid "who sent
this" hints and anonymous free text are what got these apps punished, and fake messages are also a dark
pattern under the existing rules. The age curve also means the 18+ audience invites less than teens do, so
the loop cannot rely on mass invites; it has to rely on the built-in second person in every scan.

### 10. Wordle grid and Spotify Blend [sourced]

- Wordle went from 90 players in November 2021 to over 2 million by late January 2022. The shared grid hides the letters, so it spoils nothing and makes people curious ([Smithsonian](https://www.smithsonianmag.com/smart-news/heres-why-the-word-game-wordle-went-viral-180979439/)).
- Spotify Blend shows two people a taste-match percentage plus the one song that connects them, with a share button ([TechCrunch](https://techcrunch.com/2021/08/31/spotify-officially-launches-blend-allowing-friends-to-match-their-musical-tastes-and-make-playlists-together/)).

**So for AstroApocalypse:** Wordle is the model for the free, pre-payment card: show the shape of the
result with the answer hidden. Blend is the model for the paid card: a pair number plus the one specific
thing that binds the pair (for example the highest-scoring koota).

### 11. "Roast my feed" and Add Yours templates [sourced]

- More than 310,000 people joined the "ask ChatGPT to roast your Instagram feed" chain. It spread through a Story template made by a fan account ([NBC News](https://www.nbcnews.com/tech/social-media/viral-meme-asks-chatgpt-roast-instagram-feed-rcna167408)).
- Meta says hundreds of millions of Add Yours templates have been shared. A professor credits easy opt-in plus joining a trend ([NBC News](https://www.nbcnews.com/tech/tech-news/instagram-add-yours-templates-new-chainmail-rcna156135)).
- Instagram's head named watch time, likes and sends as the top three ranking signals, with sends weighing more for reaching non-followers ([Social Media Today](https://www.socialmediatoday.com/news/instagram-shares-algorithm-2025/738034/), Jan 2025).

**So for AstroApocalypse:** people will post a roast of themselves when a template makes it one tap. Start
an Add Yours chain from the brand account for the single-chart roast ("my rashi's roast, add yours"). Design
cards to be sent in DMs, since sends drive reach.

### 12. Indian document parodies: wedding cards, IPL tickets, ID cards [sourced]

- A parody wedding invite roasting relatives (with "in-house kalesh experts" among the guests) drew over 221,300 views on X in two days in December 2024 ([Business Today](https://www.businesstoday.in/latest/trends/story/rsvp-rishtedar-saare-vahi-pakau-hilarious-indian-wedding-invite-roasting-guests-goes-viral-457095-2024-12-12)).
- A CSK-themed invite styled as a match ticket with "Match Preview" and "Match Prediction" got over 60,000 Instagram views within hours ([Asianet](https://newsable.asianetnews.com/cricket-sports/cricket-ipl-2024-tamil-nadu-couple-s-csk-themed-wedding-invitation-goes-viral-watch-osf-sc6qgz)).
- An Aadhaar-style wedding card also went viral ([Business Today](https://www.businesstoday.in/amp/latest/trends/story/wedding-invitation-styled-like-aadhaar-card-leaves-guests-amused-goes-viral-457309-2024-12-13)).
- **Legal limits:** a UIDAI memorandum of 2 Jan 2026 prohibits stylised, modified or redrawn variants of the Aadhaar logo without written permission ([UIDAI](https://uidai.gov.in/images/OM_dated_02012026-Prevention_of_unauthorized_use_of_Aadhaar_Logo.pdf)). BCCI protects IPL names, marks and footage against unlicensed commercial use, and courts have blocked lookalike league names ([CricTracker](https://www.crictracker.com/why-the-usage-of-ipl-and-franchise-names-in-brand-content-is-against-the-law)).

**So for AstroApocalypse:** the word "kalesh" is already wedding-parody vocabulary, which suits the brand.
Use generic document skins only: a school marksheet, a shop bill, a generic cricket scorecard, a boarding
pass. Never imitate Aadhaar, PAN, passport, a real exam board, the IPL, a franchise or an airline.

### 13. Red-flag/green-flag, report-card, certificate and ticket memes [thin]

I could not source these. My read of the formats:

- **Red flag / green flag:** a two-column verdict about a person. It works because it is a ranking of someone's traits that the viewer can argue with.
- **Relationship report card and "kundli milan certificate":** a mock-official verdict with subjects, marks and a remark. It works because the marks are specific and the authority is fake.
- **Boarding pass, ticket, ID card:** two names and a route ("from A to B"), which suits pairs.

**So for AstroApocalypse:** Ashtakoota is already a marksheet: eight subjects with maximum marks of 1 to 8
that total 36. No other format maps onto the real maths this exactly, so the marksheet should be the paid
hero artifact. Red and green flags become one content block inside it, not a separate card.

### 14. Audience facts that shape the artifacts [sourced]

- Instagram ad reach in India was 481 million in late 2025; Snapchat 213 million ([DataReportal](https://datareportal.com/reports/digital-2026-india?rq=india+2026)).
- In a Viacom study of 11,000 Indians aged 13 to 25 (undated), 58% said some content is too private to share with everyone and almost two-thirds wanted posts to vanish after 24 hours ([Viacom](https://insights.viacom.com/post/indian-youth-and-the-emergence-of-dark-social/)).
- In a dating-app press release (April 2025, no sample size given), 51% of Indian singles said zodiac signs matter in attraction and 27% always check a match's sign ([Tribune](https://www.tribuneindia.com/news/business/astro-dating-is-in-happn-reveals-51-of-indian-singles-consider-zodiac-compatibility)). Treat as weak evidence.
- 68% of Indian Gen Z YouTube users use slang they first heard in videos ([Business Today](https://www.businesstoday.in/technology/news/story/indian-gen-z-embraces-translated-international-content-as-language-barriers-dissolve-507375-2025-12-19)).

**So for AstroApocalypse:** many users will not post a couple result publicly, least of all where family
can see it. Make "send to them" the primary button and "post to Story" the second. Default couple cards to
nicknames, offer a hide-names toggle, and make the single-person roast the artifact meant for public
posting.

---

## A3 · Eight candidate share artifacts

Shared rules for all eight:

- **Canvas:** 1080 × 1920 with a 1080 × 1350 core (see A1).
- **Fixed footer inside the core:** "For entertainment only" in small type; wordmark; short URL as text (`astroapocalypse.com/c/XXXX`) plus a 160 px QR. Text URL matters because a Story viewer cannot tap an image.
- **Nicknames only.** No birth date, time or city on any card.
- **Pre-payment cards carry no score digit and no hint of digit count.** Note a conflict to resolve: the brief and one version of the project rules say the score is fully sealed, while `CLAUDE.md` on disk and `api/card/[id]/route.tsx` currently print the first digit ("7?"). The designs below assume fully sealed. Per-koota marks are also hidden before payment because they sum to the score.
- **No LLM-written numbers.** Every figure on a card comes from the engine.

### Ranking by expected shares

Expected shares = how many are created × how often each is shared × how many people each share reaches.
This is my estimate; instrument `share_clicked` and `link_opened` per artifact from day one and re-rank.

| Rank | Artifact | Free or paid | Why it ranks here |
|---|---|---|---|
| 1 | Roast Poster (single chart) | Free | Largest volume, needs one person's data, safe to post publicly, fits the Add Yours chain |
| 2 | Result Withheld (sealed send) | Free | Every pair scan has a built-in recipient; drives the loop and the payment |
| 3 | Guna Marksheet | Paid | The big number, exact fit to the maths, works at every score band |
| 4 | Squad Lineup | Paid (₹69) | Fewest created, but each names 3 to 6 people and lands in a group chat |
| 5 | Daily Kalesh notification card | Free | Low per-card reach, repeats daily |
| 6 | Partnership Scorecard | Paid skin | Strong in cricket season, mostly a skin of the marksheet |
| 7 | Kalesh Bill | Paid skin | Proven costume, but less personal than the marksheet |
| 8 | Kalesh Invite | Paid skin | Funniest, highest rule risk, needs the most copy |

### 1. Roast Poster (single chart, free)

- **Layout:** full-bleed colour field. Top-left a small stamp: nickname, Moon rashi and nakshatra. Centre: one roast line in very large type, at most 14 words, 5 lines. Below it a single big number, the "Astro-Rizz" out of 100 (feature 6), with a three-word label. Bottom of core: footer.
- **Content blocks:** stamp · roast line · one number · "computed from" strip listing the two or three placements used (for example "Venus in Scorpio · Mars in 7th").
- **Personal:** nickname, rashi, nakshatra, the placements, the number.
- **Hook for the viewer:** "what would mine say?" It is the Co-Star screenshot with a number attached.
- **CTA and URL:** "Get roasted free" and `astroapocalypse.com/roast`. No QR needed in the Story; keep it in the WhatsApp version.
- **Rules check:** roast targets placements only. The number is an invented index, so label it "our formula, for fun" on the result page.

### 2. Result Withheld (pair, free, built to be sent to the other person)

- **Layout:** styled as an exam result slip. Header "RESULT: WITHHELD". Two name rows ("Candidate A: Chiku", "Candidate B: Momo") with each one's rashi. A black redaction bar where the total would be. One unredacted line: the pair roast. A red rubber stamp: "Sealed. Both candidates may view."
- **Content blocks:** header · two candidates · redaction bar · one roast line · stamp · footer.
- **Personal:** both nicknames, both rashis, one roast line built from a real fact (for example the Gana pairing).
- **Hook for the viewer:** their own name is on it and the result is hidden. This is the Wordle principle: the shape without the answer.
- **CTA and URL:** primary button on the page is "Send to Momo on WhatsApp" using a `wa.me` share link (free; no Business API). The link's OG image is the 1200 × 630 and 800 × 800 version of this card. Recipient page opens on the roast about them, then offers the unlock.
- **Rules check:** "withheld" is literally true, so it is not fake urgency. No timer, no "expires".

### 3. Guna Marksheet (pair, paid hero)

- **Layout:** a school marksheet on off-white paper. Header: "Guna Milan Board · Statement of Marks" (invented board, no real board's look). Roll no. = scan ID. Table of eight rows: subject, maximum marks, marks obtained, remark. Total row "__ / 36" in the largest type on the card. Below: "Division" = the pair type name (feature 21). A "Class teacher's remark" box with one AI-written line. Two small flag chips: one green, one red, each a computed fact.
- **Content blocks:** header · candidates · 8-row table · total · division · remark · two flags · footer.
- **Personal:** both nicknames, eight real marks, the total, the type name, two facts.
- **Hook for the viewer:** a big number they can compare against, and a table to argue over ("how did you two get 0 in Nadi?").
- **CTA and URL:** "Check yours. Beat __/36?" with QR and text URL to the challenge link.
- **Rules check:** the Varna row uses a neutral subject name and never the category labels (rule 6). The current Nadi label in `lib/copy.ts` reads "energy & health compatibility"; drop "health" to stay inside the no-health-claims rule. Show the "birth time unknown" caveat as a footnote when the engine flags `uncertain`.

### 4. Squad Lineup (3 to 6 people, paid)

- **Layout:** festival-poster hierarchy. Squad name at top (editable). Names stacked by type size in order of a computed "holds the group together" rank. Each name carries a role tag: Chaos Agent, Peacemaker, Group Therapist, Ghost, Planner, Instigator. Bottom strip: "Most compatible pair" and "Most kalesh-prone pair" with the two nicknames each.
- **Content blocks:** squad name · ranked names with roles · two pair call-outs · squad score · footer.
- **Personal:** every member's nickname and role; two named pairs.
- **Hook for the viewer:** being named and given a role in front of the group. Everyone named has a reason to reply.
- **CTA and URL:** "Make your squad's lineup" with the squad link. Role assignment must be a deterministic engine rule (for example lowest average pair score = Chaos Agent).
- **Rules check:** every role is affectionate. No "worst friend" label. Hide-name toggle per member.

### 5. Daily Kalesh notification card (free, daily)

- **Layout:** a phone lock screen. Time and date at top. One notification bubble from "AstroApocalypse" with a title and a two-line body. Under it a thin "kalesh meter" with five segments. Small line: the real transit behind it ("Moon enters your 8th from Chandra lagna, 2:14 pm").
- **Content blocks:** date · notification · meter · transit line · streak count (only if 3 or more) · footer.
- **Personal:** rashi, the transit as it falls for that rashi, the user's streak.
- **Hook for the viewer:** reads like a rude message from an app. "What did mine say today?"
- **CTA and URL:** "Today's kalesh for your rashi" and `astroapocalypse.com/daily`.
- **Rules check:** no health, money or outcome predictions; keep it to mood and friction.

### 6. Partnership Scorecard (pair, paid skin)

- **Layout:** a generic cricket scorecard. Header "Partnership: Chiku & Momo". Big figure "24/36" styled as runs. Rows: "Top scorer" (highest koota), "Duck" (any koota at zero), "Extras" (dosha cancellations from the engine), "Fall of wickets" (the two lowest kootas), "Player of the match" (one nickname, by a fixed rule). Footer line "Match status" = type name.
- **Content blocks:** header · score · five rows · status · footer.
- **Personal:** nicknames, the same eight marks re-labelled.
- **Hook for the viewer:** cricket language makes the numbers readable at a glance.
- **CTA and URL:** "Your partnership?" with QR.
- **Rules check:** no "IPL", no franchise names, colours or logos, no player names.

### 7. Kalesh Bill (pair, paid skin)

- **Layout:** a narrow thermal receipt (about 620 px wide) photographed on a plain surface. Shop name "AstroApocalypse Kalesh Stores". Line items are the eight kootas with marks as "amount". Below the total: "Service charge: Nadi dosha" or "Discount: dosha cancelled" when the engine reports it. "Cashier: Shani". Barcode = scan ID.
- **Content blocks:** shop header · items · adjustments · total · cashier line · barcode · footer.
- **Personal:** nicknames as "Bill to", the marks, the adjustments.
- **Hook for the viewer:** monochrome and narrow, so it stands out in a Story tray.
- **CTA and URL:** printed as the receipt's last line: "Get your bill: astroapocalypse.com".
- **Rules check:** no ₹ symbols on the items, so it cannot be read as a money claim or a price.

### 8. Kalesh Invite (pair, paid skin)

- **Layout:** a parody invitation in ornate borders. "You are cordially warned." Two nicknames in script type. "Venue: the group chat." "Programme": three timed items built from facts ("7:00 pm, Gana mismatch begins"). "RSVP: the in-house kalesh experts."
- **Content blocks:** header · names · venue · programme · RSVP · footer.
- **Personal:** nicknames, three facts as programme items.
- **Hook for the viewer:** every Indian knows the template; friends are cast as the relatives.
- **CTA and URL:** "Print your own invite" with QR.
- **Rules check:** this is the riskiest card. No religious symbols, no deity names, no "weds", no wedding date, nothing that reads as a marriage prediction. If those limits make it unfunny, cut it and ship a boarding-pass skin instead ("From: Vrishabha · To: Vrischika · Turbulence expected").

**Rejected:** a "Kundli Milan Certificate" (the marksheet does the same job with more to argue about) and
any government-ID lookalike (UIDAI memo above).

---

## B · Feature ideas (31)

Effort: S = under a week, M = one to three weeks, L = a month or more, for the current stack.
Verdicts: **Launch**, **Next**, **Later**, **Kill**.

| # | Feature | Viral or retention mechanism | Effort | Risk | Verdict |
|---|---|---|---|---|---|
| 1 | Squad chemistry with roles ("Chaos Agent") | Names 3 to 6 people, lands in a group chat, each named person replies | M | Low. Keep roles affectionate | **Launch** |
| 2 | Result Withheld send-to-partner flow | Every scan has a built-in recipient whose name is on the card | S | Low. No timers | **Launch** |
| 3 | Rashi Roast poster + Add Yours chain | Self-roast is proven to chain (310k on one template) | S | Low | **Launch** |
| 4 | Guna Marksheet + Story mode | Big number, table to argue over | M | Low. Fix Nadi "health" label | **Launch** |
| 5 | Pair type names for every score band | Fixes "only high scorers share" (Duolingo) | S–M | Low. Must be a fixed rule, not LLM | **Launch** |
| 6 | Astro-Rizz score (single chart, 0–100) | One free big number for single people; widens the market beyond couples | M (engine formula + tests) | Brand: it is an invented index, say so. No appearance jokes | **Launch** (inside #3) |
| 7 | Guess-the-score challenge link | Viewer guesses before the reveal; gives the recipient something to do without entering data | S | Low. Only for paid scans, so nothing sealed leaks | **Launch** |
| 8 | Daily Kalesh + web push | Daily return; notification is a screenshot artifact | M | iOS needs the site added to the Home Screen first ([OneSignal](https://documentation.onesignal.com/docs/en/web-push-for-ios)); reach will be mostly Android | **Launch** (Android push, in-page for iOS) |
| 9 | Real-transit alerts (Mercury retrograde starts, eclipses) | Honest urgency: the date is astronomical, not invented | S (uses `/transits`) | Low | **Next** (ride on #8) |
| 10 | Valentine's Week pack (7 daily cards, 7–14 Feb 2027) | Calendar moment. Instamart peaked at 1,042 orders a minute on 14 Feb 2026 ([afaqs](https://www.afaqs.com/marketing/1042-chocolates-a-minute-rs-25000-carts-what-instamarts-valentines-data-reveals-11121033)) | M | Low | **Next** (first campaign after launch) |
| 11 | Gift a scan | Nearly half of Valentine carts were delivered to someone else (same source) | S–M | Payment rules already cover it | **Next** |
| 12 | Cricket scorecard skin | Seasonal relevance | S | IP: generic cricket only | **Next** (before the 2027 T20 season) |
| 13 | "Aunty mode" vs Gen Z mode toggle | Same facts in two voices; the contrast is the screenshot | S–M | Formal voice can read as real matrimonial advice. Keep the disclaimer visible in both | **Next** |
| 14 | Percentile ("more chaotic than 82% of pairs this week") | Percentile raised Duolingo share rates | S | Rule 5: real DB counts only, hide under a minimum sample | **Next** (needs volume) |
| 15 | College and city leaderboards | Local rivalry | M | Self-declared colleges can be gamed. Aggregate only, no individuals, hide under 100 | **Next** |
| 16 | Milan Party (room code, everyone joins, ranks every pair in the room) | Wrapped Party model; suits hostels | L | Low | **Next** |
| 17 | Instagram comment-to-DM for brand reels | Removes the "link in bio" step | S (third-party tool) | User must initiate; 24-hour window ([ManyChat](https://manychat.com/blog/instagram-dm-automation-rules/)) | **Next** |
| 18 | Friend vote on a shared result ("who starts the fights?") | Gas-style pre-written poll | M | Options must be pre-written and kind. No free text | **Next** |
| 19 | Hinglish as the default voice | 68% of Gen Z reuse video slang | S (copy) | Low | **Launch baseline** (a copy decision, not counted in the six) |
| 20 | Regional languages (Tamil, Telugu, Bengali, Marathi) | Reach beyond the Hindi belt | L | Humour does not translate; Duolingo calls localisation its biggest yearly project. Card font shaping untested | **Later** |
| 21 | Voice-note roast (TTS) | WhatsApp voice notes are native [thin] | M | Per-clip cost. Never imitate a real person's voice: a court held AI cloning of a singer's voice violated her rights ([Legal500](https://www.legal500.com/intelligence/india/technology/personality-rights-and-the-bachchan-cases-a-new-chapter-in-indian-jurisprudence)) | **Later** (small test) |
| 22 | "Ex-Ray" (roast my ex) | Strong emotional pull [thin] | S | Safety: breakups, harassment. Roast the pairing, not the person. No "send to ex" button. Reuse the distress detection planned for Kalesh Decoder | **Later** |
| 23 | Referral credits (₹10) | Incentive | M (PRD 5.11) | Abuse caps | **Later**. It rewards sharing but does not cause it |
| 24 | Graha Streak + freeze | Habit | S | Low. Expect a small effect (Duolingo's freeze change: +0.38%) | **Later** |
| 25 | WhatsApp bot | Meets users where they are | L | Cost: marketing templates about ₹1.09 each; service replies free only for the first 1,000 a month from Oct 2026, then about ₹0.145 (vendor figures, verify with Meta: [AiSensy](https://m.aisensy.com/blog/whatsapp-pricing-update-october-2026/)) | **Later**. Never for daily pushes: ₹1.09 a day against a ₹49 sale |
| 26 | Celebrity matches | Curiosity | S | Legal: Delhi High Court orders in 2025 barred unlicensed commercial use of celebrity names and likenesses; parody may be allowed (same Legal500 source). A paid product is commercial use | **Later**, text-only and free, after a lawyer reviews. No photos, no voices |
| 27 | Fictional-character matches | Fandom | S | Copyright and trade marks on film characters [thin] | **Kill** unless licensed |
| 28 | Anonymous crush check | Curiosity | M | Highest safety risk in this list (NGL, Sarahah). The existing "sealed" result already carries the curiosity | **Kill** as anonymous. Reconsider only as double opt-in, where both people enter each other |
| 29 | Breakup forecast | Shock | S | Breaks the "no marriage-outcome claims" rule and can hurt someone in distress | **Kill**. Daily Kalesh covers friction without predicting an ending |
| 30 | Instagram AR filter | Camera-native | L | Platform dependency. My recollection is that Meta closed third-party effects in January 2025; unverified | **Kill** for Instagram. Snapchat lens: Later |
| 31 | Last Orbit mini-game | Time on site | built | It does not feed the scan-and-send loop [my judgement, no data] | **Demote** off the main nav; decide from usage data |

### Launch set (six)

1. **Result Withheld send-to-partner flow** (#2), with the OG image pair. This is the core loop.
2. **Roast Poster with Astro-Rizz** (#3 + #6), seeded with an Add Yours chain. This is the top of the funnel.
3. **Guna Marksheet with pair type names** (#4 + #5). This is what ₹49 buys and what gets posted.
4. **Squad Lineup with roles** (#1). This is the group-chat entry point and the ₹69 product.
5. **Guess-the-score challenge link** (#7). This gives the recipient an action.
6. **Daily Kalesh card with Android web push** (#8). This is the return channel.

Hinglish copy is the baseline for all six.

### Next set (in order)

1. Valentine's Week pack + gift a scan (#10, #11), built in January for 7 Feb 2027.
2. Real-transit alerts (#9).
3. Percentile and college or city boards (#14, #15), once counts pass the minimum.
4. Cricket scorecard skin (#12).
5. Aunty mode (#13).
6. Comment-to-DM on brand reels (#17).
7. Milan Party (#16).
8. Friend vote (#18).

### Three issues to settle before building

- **Score sealing.** The brief says sealed; the repo shows the first digit. Decide once; the free card design depends on it.
- **Age.** The brief gives a 16–26 audience and an 18+ notice. India's DPDP Act requires verifiable parental consent for a child's data and restricts tracking of children; those fiduciary obligations take effect on 13 May 2027 ([Bar & Bench](https://www.barandbench.com/view-point/meity-notifies-final-digital-personal-data-protection-rules-2025)). That source did not state the age threshold, so confirm it with a lawyer. Until then, treat streaks, push and leaderboards as 18+ features behind the age gate.
- **Retention versus the 30-day purge.** Daily Kalesh, streaks and re-scans need something to persist after birth inputs are deleted. Decide whether a stored rashi (not birth data) is acceptable, and say so in the privacy page.

---

## Top 10 recommendations (ranked)

1. **Make "send to the other person" the primary share action**, with their name on a sealed card and proper WhatsApp OG images (1200 × 630 and 800 × 800, under 600 KB). Public posting is secondary for couples.
2. **Ship the Guna Marksheet as the paid hero card.** Eight kootas totalling 36 is already a marksheet; no other skin fits the maths as exactly.
3. **Give every score band a type name worth owning.** Duolingo found the top 10% made over half of shares until it added styles.
4. **Put the single-chart Roast Poster at the top of the funnel** and start an Add Yours chain from the brand account. It is the one artifact people can post publicly without exposing a relationship.
5. **Lead every card with a computed fact in large type; the joke is the caption.** Spotify's 2025 recovery came from more data and no visible AI.
6. **Build all artifacts on one 1080 × 1920 canvas with a 1080 × 1350 core**, URL as text inside the core, hide-names toggle on every card.
7. **Use only generic document skins.** No Aadhaar-style, exam-board, IPL, franchise, airline or celebrity look-alikes.
8. **Ship the Squad Lineup with deterministic roles.** It names the most people per share and suits group chats.
9. **Treat Daily Kalesh as a return channel, written to be screenshotted**, with Android web push and real transit dates. Do not use paid WhatsApp templates for it.
10. **Kill breakup forecast and anonymous crush check; hold celebrity matches for legal review.** Each breaks an existing rule or repeats what got NGL and Sarahah punished.

**Measure from day one:** per artifact, `created`, `share_clicked`, `link_opened`, `recipient_scanned`,
`paid`. The ranking in A3 is a hypothesis until those numbers exist.
