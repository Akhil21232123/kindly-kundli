# 01 · Viral mechanics (R1)

**Question:** what makes a consumer web toy go viral among Indian Gen Z in 2024–2026, and how do we build that into AstroApocalypse?

**Short answer:** the things that spread are not "apps people like". They are *one image* that says something about the poster, leaves the viewer with an unanswered question about themselves, and lets the viewer answer it in under a minute. Every case below is a variation of that. AstroApocalypse already has the raw material (two names, a roast, a sealed score). What it lacks is a result that is built as a story card first, and a flow where the viewer's fastest path is "run mine against the person who posted".

**Method and limits.** 38 web searches plus about 70 page reads, 14 Dec 2026. The shared search budget ran out before I could cover everything, so these gaps are open and marked inline: India meme-page rate cards, Indian campus-ambassador pay, WhatsApp India user counts, share-rate benchmarks for quiz results, and Web Share API behaviour. Several India "survey" numbers come from company press releases; I flag those.

---

## 1. Case studies

### 1.1 Spotify Wrapped: the template everyone copies

- [Wrapped 2025 reached 200 million engaged users in 24 hours](https://techcrunch.com/2025/12/04/spotify-says-wrapped-2025-is-its-biggest-yet-with-200m-users-in-its-first-day) (62 hours the year before) and over 500 million shares, up 41%. India is named among the top markets.
- The 2025 additions were all comparison features: "listening age", group comparison, and Wrapped Party, its first live multiplayer mode.
- The best explanation on offer is [optimal distinctiveness](https://fortune.com/2025/12/03/why-spotify-wrapped-marketing-genius-individuality-uniqueness-belonging-psychology/): a result that shows you are like your friends and also a bit unusual. That is one professor's reading of a 1991 theory, not a study of Wrapped.

**So for AstroApocalypse:** every card needs one line of "same as everyone" (rashi, a shared trait) and one line of "only you two" (a computed oddity such as a rare koota combination). A card that is only a score has neither.

### 1.2 Receiptify and Instafest: one student, one image, no budget

- [Receiptify](https://heavy.com/news/2020/09/receiptify-spotify) (Sept 2020, a first-year student) turned top tracks into a shopping receipt. It ran on a free hosting tier, and the output was a downloadable image; on mobile the download often failed and people screenshotted instead.
- [Instafest](https://today.usc.edu/instafest-usc-student/) (Nov 2022) turned the same data into a festival poster and passed 16 million users in about a week. The seeding was the founder's own Instagram story plus friends' stories. A later "Basic Score" rated how mainstream your taste was.

**So for AstroApocalypse:** the win was a *familiar physical object* (receipt, poster) carrying personal data. Our equivalent objects are already in Indian culture: a kundli chart, a wedding card, a shaadi biodata, an FIR, a cricket scorecard. Pick one skin as the hero and make the others unlockable themes. Also design for the screenshot: the result screen itself must be the card, because many people never press "download".

### 1.3 tbh and Gas: density beats reach

- [tbh hit 5 million downloads in nine weeks with no marketing spend](https://www.indiehackers.com/post/nikita-bier-got-5m-users-in-2-months-with-a-0-marketing-budget-and-then-sold-his-business-to-facebook-for-30m-he-did-it-twice-b3e0cc1c68); Gas reached 10 million users in three months. Gas had [crossed $3 million net revenue by Nov 2022](https://appfigures.com/resources/insights/20221111/amp?f=5).
- The launch trick: one private Instagram account per school, follow students, then flip it public with the link at 4 pm so the whole school arrives together.
- [Bier's rules](https://lennysnewsletter.com/p/how-to-consistently-go-viral-nikita-bier): show the value in the first three seconds, and note that invites per user drop about 20% for each year of age from 13 to 18.
- Paid feature: reveal who picked you. Content was compliments only.

**So for AstroApocalypse:** launch one campus at a time so that a student sees three friends' cards in one evening. A thin national launch gives nobody that feeling. Our constraint: we carry an 18+ notice, so the school-level playbook is closed to us. Colleges only.

### 1.4 NGL: the Instagram story link loop, and how it got fined

- [NGL passed 15 million installs and $2.4 million in spend by July 2022](https://techcrunch.com/2022/07/11/anonymous-social-ngl-tops-15m-installs-2-4m-in-revenue-as-users-complain-about-being-scammed), with about 1.5 million installs from India.
- The whole loop was [a personal link posted on your story](https://techcrunch.com/2022/06/29/anonymous-social-apps-shift-their-attention-to-instagram-in-the-wake-of-snapchats-ban). No Meta integration was needed.
- It then sent bot-written "messages from friends" and sold hints about the sender. The [FTC settlement was $5 million, with a ban on under-18 users](https://techcrunch.com/2024/07/09/ftc-bans-ngl-from-offering-its-anonymous-social-app-to-minors).

**So for AstroApocalypse:** copy the link-on-story loop; never copy the fake activity. No "someone checked your chart" message unless a real person did, and the sealed score must always be a real computed number behind the seal. This is also what India's dark-pattern rules require (section 5.3).

### 1.5 BeReal: paid ambassadors work, novelty does not last

- [US campus ambassadors were paid $30 per referral and $50 per download-plus-review](https://sacra.com/q/how-did-bereal-get-so-popular/).
- [Daily users peaked near 15 million in Oct 2022 and fell to about 6 million by spring 2023](https://en.wikipedia.org/wiki/BeReal); it sold for a reported €500 million in 2024.
- a16z's [ambassador guide](https://future.a16z.com/college-ambassador-program-how-to-for-startups/) warns against launching on campus before the product holds people, and against downloads bought with free drinks.

**So for AstroApocalypse:** expect a spike, not a plateau. Plan revenue for the spike (₹49 unlock at the peak of curiosity) and give people a reason to return that is not the same toy (new person to test, Daily Kalesh, festival and Valentine's editions).

### 1.6 Co-Star and The Pattern: astrology spreads as screenshots

- Co-Star's growth came from [blunt daily notifications that users screenshotted](https://dailydot.com/unclick/co-star-astrology-app-push-notifications-memes) and from a prompt, on screenshot, to tag its account. It had [3.4 million downloads by Oct 2019, 73% of them in the previous ten months](https://omr.com/de/daily/co-star-app-viral), and [20 million by April 2021](https://en.wikipedia.org/wiki/Co-Star).
- Its only purchase then was $3 to add a friend who was not on the app: paying to check compatibility with a specific person.
- The Pattern [crashed under load after one Channing Tatum video](https://refinery29.com/en-us/2019/07/237785/channing-tatum-pattern-app-explained) asking how it knew so much about him.

**So for AstroApocalypse:** the shareable unit in astrology is a short, rude, oddly specific sentence. Each result needs one line of 12 words or fewer that works with no context. And people pay to check *one particular person*, which is exactly our ₹49.

### 1.7 FLAMES and "love calculators": the behaviour already exists

- [FLAMES](https://en.wikipedia.org/wiki/FLAMES_(game)) is a pen-and-paper crush game: cross out shared letters, count, land on Friends, Lovers, Affection, Marriage, Enemies or Siblings. Players who get a bad result retry with a different spelling. Astrotalk hosts a [FLAMES calculator in Hindi and Kannada](https://astrotalk.com/hi/flames-calculator), which suggests real search demand.
- Evidence is thin: I found no usage numbers for FLAMES in India.

**So for AstroApocalypse:** FLAMES is the clunky workaround that Bier says to look for. Position the free hook as "FLAMES, but with real maths". Two lessons from it: the input is two names and takes ten seconds, and the output is one word. Our free result needs a one-word or two-word verdict title as well as the roast. Do not use "Marriage" as a verdict; that breaks the no-marriage-outcome rule.

### 1.8 Roast formats: people do post their own roast

- The ["roast my Instagram feed" trend](https://www.nbcnews.com/tech/social-media/viral-meme-asks-chatgpt-roast-instagram-feed-rcna167408) drew over 310,000 participants through one Instagram "Add Yours" story template.
- [Wordware's Twitter roast](https://kozera.substack.com/p/story-of-the-legendary-launch-wordware) (2024) included a two-person compatibility report, drove about 272,000 sign-ups, and cost about $45,000 in model and hosting bills in three days. The team switched a paywall on and off to control load.
- [Zomato's year-end recap](https://www.afaqs.com/marketing/zomatos-new-year-wrapped-roasts-consumers-for-their-past-purchases-8588461) roasted users for their orders rather than praising them.
- Meta says ["hundreds of millions" of Add Yours templates](https://www.nbcnews.com/tech/tech-news/instagram-add-yours-templates-new-chainmail-rcna156135) have been shared.

**So for AstroApocalypse:** the roast is the right free product. Two build items: (a) seed an Add Yours template ("Add yours: what the stars said about you two") through creators at launch, and (b) cap the cost per free result before launch, with cached roast lines keyed on the computed facts and a template fallback, because a spike will otherwise produce a model bill before it produces revenue.

### 1.9 Indian cases, 2025–2026

- **AI photo trends.** [India led the world on Gemini's "Nano Banana"](https://techcrunch.com/2025/09/17/india-leads-the-way-on-googles-nano-banana-with-a-local-creative-twist): daily installs went from 55,000 to 414,000 in 13 days, driven by local formats (retro Bollywood sarees, figurines). India was 1.5% of spending.
- **Tinder went astrology-first in India.** [Astrology Mode](https://www.passionateinmarketing.com/tinder-introduces-astrology-mode-as-young-india-moves-towards-more-intentional-dating/) launched in 2026 with sun, moon and rising signs. Its [Astro Awards](https://indiantelevision.com/iworld/tinder-turns-to-astrology-as-mumbai-street-campaign-sparks-dating-debates/) campaign gave each sign a Hinglish title: Scorpio is "Kalesh Magnet", Cancer is "Kyu Nahi Ho Raha Move On?".
- **Play Auction**, a solo-built IPL auction game, got [1.5 million visits in a month with no marketing](https://www.digit.in/features/gaming/this-solo-indian-developer-built-a-cricket-game-that-crossed-1-5-million-visits-without-ads-money-or-fantasy-bets.html). A room cannot start until the host invites friends, and finished squads get posted to WhatsApp.
- **Swiggy's annual report** makes news with [single extreme users and city rivalries](https://www.swiggy.com/corporate/press-release/how-india-swiggyd-2025-a-feast-for-the-fast-the-foodie-and-the-future/) (one Mumbai user, 3,196 orders).
- **Friendship quiz links** ("how well do you know me") have circulated on WhatsApp for years: [make a quiz about yourself, send the link, compare scores](https://www.gizbot.com/amphtml/apps/features/friendship-quiz-how-to-play-share-friendship-quiz-on-whatsapp-072500.html).
- **Heartbreak meme pages.** ["Dekh Pagli"](https://www.oneindia.com/partner-content/dekh-pagli-how-a-meme-page-became-the-therapy-session-for-india-s-broken-hearts-7787171.html) claims 2 million followers on ghosting and "last seen" jokes in street Hindi (partner content, self-reported).
- Instagram's own [2025 India recap](https://about.fb.com/news/2025/12/what-kept-india-scrolling-in-2025/) is cricket, Bollywood nostalgia and one-line audio memes.

**So for AstroApocalypse:** four things to take. (1) Hinglish award titles per pair are a proven format; Tinder using "Kalesh Magnet" confirms our vocabulary and also means a large competitor now occupies sign-level jokes, so our edge has to be the pair-level, real-chart roast. (2) Indian virality brings volume, not revenue per user; ₹29–₹69 pricing is right. (3) The one-to-many quiz link ("everyone test yourself against me") is native to WhatsApp and we do not have it. (4) Publish real aggregate stats from our own database as the press hook ("Most kalesh city this week").

---

## 2. Anatomy of the share loop

| Stage | What the winners did | AstroApocalypse today | Gap |
|---|---|---|---|
| Trigger | A date (Wrapped), a friend's story (Instafest, NGL) | None | Needs a friend's card as the trigger |
| Artifact | One 9:16 image shaped like a known object | Result page | Needs a designed card |
| Identity signal | "This is my taste / my sign / my roast" | Roast text | Needs a two-word title |
| Social currency | Funny, rude, specific | Roast is there | Needs one line that stands alone |
| Curiosity gap | "What's mine?" | Sealed score | Strong; unused on the card |
| Entry | Link on story, three seconds to value | Two-person form | Needs a one-person prefilled form |

**2.1 Private sharing matters more than public.** Instagram's head says [watch time, likes and sends are the top three ranking signals](https://www.socialmediatoday.com/news/instagram-shares-algorithm-2025/738034/), with sends weighing more for reach beyond followers. Snap's India study reports [76% of Gen Z prefer sharing updates with a close circle](https://newsroom.snap.com/india-the-gen-z-playbook). YPulse describes young users [posting less on public grids](https://www.ypulse.com/newsfeed/2026/01/12/public-feeds-are-out-the-cozy-web-is-in/) and more to private lists (no figures given).

**So for AstroApocalypse:** treat the DM and the WhatsApp chat as the main channel and the public story as the second. Measure sends per result, not story posts.

**2.2 Where a result goes depends on who is named in it.** This is my inference from the cases, not a measured finding:

- **Public story:** results that flatter or are safely funny, and name nobody at risk. Best friend, sibling, a celebrity, a cricketer.
- **Close-friends story:** a crush or a situationship, where the name is the gossip.
- **WhatsApp 1:1:** sent straight to the other person as a flirt or a dare.
- **WhatsApp group:** squads, and screenshots of a couple's result sent to tease them.

**So for AstroApocalypse:** ask "who is this?" before the result (crush, partner, ex, bestie, sibling, celebrity) and let it change the card and the default share button. Crush and ex results default to "Send to them" and "Close friends", with an option to hide the second name on the card ("Me × someone whose name starts with R"). Bestie and celebrity results default to "Story".

**2.3 Multi-player loops that worked.**

- **Reply to me:** NGL, friendship quizzes. One poster, many responders.
- **Fill my room:** Play Auction, Wrapped Party. The product does not start until others join.
- **Pay to see one person:** Co-Star's $3 friend add, Gas's reveal.
- **Chain template:** Add Yours.

**So for AstroApocalypse:** we have a pair product but no one-to-many loop. Section 5.2 adds it.

---

## 3. India specifics

**3.1 Astrology demand in this age group is real and is about relationships.** [AstroSage's AI astrologer logged about 14 crore questions in Jan–Nov 2026](https://dailypioneer.com/india/gen-z-asks-ai-astrologer-most-on-marriage-study-finds); 43% came from users aged 14–29, and their top topics were marriage (27%), careers (25%) and relationships (24%). A [happn release](https://www.tribuneindia.com/news/business/astro-dating-is-in-happn-reveals-51-of-indian-singles-consider-zodiac-compatibility) says 51% of Indian singles think signs matter in attraction and 27% always check a match's sign (no sample size; treat as directional). [Astrotalk has about 50 million downloads](https://therevealer.org/why-young-indians-are-turning-to-astrology-apps-for-answers/). Commentary describes [kundli matching as "having a moment"](https://theprint.in/opinion/pov/matching-kundalis-cool-again-indias-youth-consulting-sun-moon-stars/2594828/) with parents pushing it.

**So for AstroApocalypse:** the hook "check your kundli match before your mum does" is culturally accurate and funny without making an outcome claim. Guna Milan out of 36 is a number every Indian family already recognises, which is a head start Co-Star never had. Keep "manglik" off the share card: it is tied to marriage outcomes and to family pressure, and a joke about it lands on real anxiety.

**3.2 Language.** An IIT Delhi study of 260,000 posts found [over 34% of users prefer Hinglish](https://www.dtnext.in/lifestyle/wellbeing/hinglish-helps-users-engage-more-effectively-with-a-broader-audience-study-790290) to reach followers. Kantar/IAMAI report [57% of internet users prefer regional-language content](https://www.businesstoday.in/amp/technology/news/story/indias-internet-revolution-key-insights-from-kantar-and-iamai-report-461043-2025-01-16). AstroSage's question languages rank English, Hindi, Marathi, Bengali, Tamil, Kannada, Telugu. Open magazine documents [regional hybrids in private chats](https://openthemagazine.com/cover-stories/hey-there-delulu) (Kannada "da", Tamil film references) and says tone depends on the platform: WhatsApp is warmer and more local.

**So for AstroApocalypse:** default to Roman-script Hinglish. Add a roast-language switch on the result (English, Hinglish, then Tenglish, Tanglish, Kanglish, Marathi-English, Bengali-English, all in Roman script). Since the model only rewrites computed facts, a new language is a prompt and a review pass, not new maths. Each language opens a separate set of meme pages and campuses.

**3.3 Platforms.** [Instagram's ad reach in India is 481 million and Snapchat's is 213 million](https://datareportal.com/reports/digital-2026-india). Snap reports [250 million monthly users in India and 80% using Lenses daily](https://newsroom.snap.com/india-mau-250m). Urban 18–24s spend [over 120 minutes a day on social media](https://www.tribuneindia.com/news/business/urban-indian-youth-consumes-120-minutes-daily-of-social-media-female-users-dominate-e-commerce-attention-report/). I could not fetch a current WhatsApp India figure.

**So for AstroApocalypse:** three share targets, in this order on the result screen: WhatsApp, Instagram story, Snapchat. A Snapchat Lens ("which graha is ruining your love life") is a cheap second-wave experiment, not a launch item.

**3.4 Devices and data.** In 2025, [16% of phones shipped in India cost under $100 and 41% cost $100–200](https://www.idc.com/resource-center/press-releases/india-smartphone-market-2025-2026/). Data is not the constraint it was: [31 GB per user per month](https://www.deccanherald.com/technology/indias-average-monthly-mobile-data-usage-per-user-hits-31gb-in-2025-nokia-3950714) and a [median mobile speed near 132 Mbps](https://datareportal.com/reports/digital-2026-india).

**So for AstroApocalypse:** the limit is cheap processors and low memory, not bandwidth. Heavy animation is fine if it is skippable and steps down on weak devices. Render the share card on the server as an image so it looks identical on a ₹8,000 phone, and keep it small enough for WhatsApp (next point).

**3.5 WhatsApp previews have hard limits.** [WhatsApp's documentation](https://developers.facebook.com/documentation/business-messaging/whatsapp/link-previews/) requires `og:title`, `og:description`, `og:url` and `og:image` in the `<head>`, within the first 300 KB of HTML, with an image under 600 KB and at least 300 px wide.

**So for AstroApocalypse:** every result link needs its own preview image with both nicknames and the title on it, and the roast line as the description. A generic site preview wastes the WhatsApp channel.

**3.6 Cultural formats.** The formats that travelled in India in 2025–2026 were cricket scorecards and auctions, 1990s–2000s Bollywood nostalgia, and one-line Hinglish titles.

**So for AstroApocalypse:** card themes to build first: "Shaadi card", "Scorecard" (36 gunas as a 36-run chase, sealed until paid), and "Filmi poster". Release a new theme at each calendar moment.

---

## 4. Seeding: how the first 10,000 arrived, and what it costs here

- **Founder's own stories:** Instafest, Receiptify. Cost: zero.
- **One community at saturation:** tbh, Gas. Cost: zero, plus manual work.
- **Paid students:** BeReal, per referral.
- **One famous user:** The Pattern.
- **A template that carries itself:** the ChatGPT roast via Add Yours.

**India costs (evidence is thin; these are rate-card baselines, not quotes).**

- Creator rate cards: about [₹200 per 1,000 followers for a story and ₹500 per 1,000 for a reel](https://www.influish.com/blog/influencer-pricing-guide-2025-what-should-you-pay-per-reel-or-post). So a 50,000-follower page is about ₹6,000 a story; 100,000 is about ₹12,000.
- A second guide prices higher: [micro creators at ₹8,000–30,000 for a story set and ₹20,000–90,000 for a reel](https://starclinch.com/blog/influencer-fees-in-india-complete-pricing-guide/).
- I found no published meme-page rate card. The only hard figure is historic: [RVCJ took ₹500–600 a post in its early years](https://www.afaqs.com/news/mktg/meme-marketing-agency-rvcj-is-breaking-bread-with-big-brands-heres-how-8603289). Get three live quotes before budgeting.
- Campus ambassadors in India are mostly paid in [certificates, goodies and performance rewards](https://internshala.com/blog/campus-ambassador-programs-in-india/); I found no per-referral rupee norm.

**So for AstroApocalypse:** a first wave can be run for roughly ₹1.5–2.5 lakh (plan in 5.4). Spend it on story placements on college and heartbreak meme pages, not on polished creators, because the product is a story card and should be seen as one.

---

## 5. The viral-loop design for AstroApocalypse

### 5.1 The single most shareable artifact: the "Verdict Card"

One 9:16 image, 1080 × 1920 px, rendered on the server.

- **Safe area:** Instagram covers [about 14% at the top and 20% at the bottom](https://www.shopify.com/blog/instagram-story-size). Keep everything important between y = 270 and y = 1536.
- **Layout, top to bottom:**
  1. Two nicknames with their moon signs: "Riya × Kabir".
  2. The verdict title, two to four words, Hinglish, computed from the chart: "Certified Kalesh Jodi".
  3. One roast line, 12 words or fewer, readable without context.
  4. Three fact chips from the real maths (for example Nadi, Bhakoot, Gana), so it looks calculated, not generated.
  5. The sealed score: a wax seal over "?? / 36". No digit and no digit count before payment.
  6. Footer: short link (`astroapocalypse.com/r/ab12`), "Run yours against Riya", "For entertainment only".
- **Variants from the same data:** a 1200 × 630 preview image under 300 KB for WhatsApp links, and themed skins (5.2, 3.6).
- **Paid card:** the seal is broken and the score shows. This is the bragging version and the only place a score ever appears.
- **Mechanics to check in the build:** Instagram does not add a link to a story automatically for a shared image. NGL solved this by copying the link and teaching the user to add a link sticker. We need the same two-step: "Save card" then "Link copied, paste it as a link sticker". Whether the browser share sheet can pass the image straight to Instagram on common Android phones is unverified here; test it on real devices.

### 5.2 Built-in reasons to involve a second and third person

1. **"Run yours against me" link (new, highest priority).** Every card link opens a form with the sharer already filled in. The viewer enters only their own date and city and gets a result in one step. One story then produces many results, not one.
2. **The other person holds the missing input.** Birth time is optional and the sharer usually does not know the other person's. "Kabir can add his birth time to sharpen this" is a true reason to send it, and it brings him in.
3. **One unlock opens it for both.** When either person pays ₹49, the other gets the unsealed result free through the link. That gives the payer a reason to send it and brings the second person in at the moment of highest interest.
4. **Split the unlock.** Offer "you pay ₹25, they pay ₹24" by UPI link. Lower price per head, and it needs both people.
5. **Squad room (₹69).** A room that only produces the group chart once three people have joined, shared as one WhatsApp group link. Output: one title per member ("the kalesh starter", "the peacemaker").
6. **"My orbit" board.** For the sharer: everyone who ran against them, shown with titles. Needs an owner decision: ranking people by score would leak relative scores before payment, so I recommend titles only, opt-in, nicknames only.
7. **Duels, not just couples.** Bestie, sibling, celebrity and cricketer modes give people a safe result to post publicly, which is what feeds the top of the loop.

### 5.3 A referral incentive that stays inside the dark-pattern rules

India's guidelines list [13 patterns, including false urgency, confirm shaming, forced action, nagging and drip pricing](https://inc42.com/buzz/govt-issues-list-of-13-dark-patterns-plaguing-ecommerce-websites), and apply to any platform selling in India.

- **Offer:** both sides get ₹10 off, stated once, in plain words, with the cap shown up front (as PRD 5.11 already plans).
- **Better than cash:** rewards that cost us nothing and are true. A new card theme unlocks when two friends have actually run a chart from your link. Show the real count.
- **Never:** countdown timers, "3 people are viewing", invented "someone checked you" alerts, a guilt-worded decline button, a forced share before showing the free result, or repeated share pop-ups. Ask to share once, on the result, and stop.
- **Price shown before the tap:** ₹49 on the seal itself, so there is no surprise at checkout.

### 5.4 Launch seeding plan

**Window.** Tinder calls [early January to Valentine's Day its peak season in India](https://www.businesstoday.in/technology/news/story/tinders-year-in-swipe-2025-dating-sunday-drives-surge-as-indian-singles-embrace-clearer-honest-connections-507848-2025-12-23). Soft-launch in January, peak push 7–14 February 2027.

| Phase | When | What | Cost (estimate) |
|---|---|---|---|
| 0. Fix the loop | Before any spend | Verdict Card, prefilled link, per-result preview image, cost cap per free result | Build time |
| 1. One campus | Week 1 | One Bangalore college. 10–15 students post their own cards the same evening. Target: 300 results, and watch whether a card produces more than one new result. | ₹0–10,000 in unlock credits |
| 2. Five campuses | Weeks 2–3 | Repeat only if phase 1 shows more than one new result per card. Unofficial college meme and confession pages, story posts with the real card. | ₹30,000–60,000 |
| 3. Meme pages | Weeks 3–5 | 10–15 heartbreak, relationship and regional-language meme pages, 50,000–300,000 followers, story placements. Seed an Add Yours template through three of them. | ₹1–1.5 lakh |
| 4. Valentine's week | 7–14 Feb | Daily themed card (Rose Day to Valentine's Day), a real "most kalesh city" stat for press and pages. | ₹30,000–50,000 |

**Stop rule:** do not buy phase 3 until phase 1 or 2 shows each shared card bringing in more than one new completed result. Paid reach on a loop below that number is just advertising.

**Illustrative arithmetic (assumptions, not benchmarks):** if 30% of results get shared, each share is seen by 150 people, 3% tap, and 60% of those finish, each result produces 0.3 × 150 × 0.03 × 0.6 ≈ 0.8 new results. The prefilled "run against me" form is aimed at the last two numbers; that is where the loop is won or lost.

---

## 6. Open questions for the owner

1. **Age.** The brief says 16–26 and also "18+ notice". The NGL case shows the regulatory risk of a teen audience. All seeding above assumes 18+ and colleges.
2. **Score rule.** `CLAUDE.md` appeared in two versions during this session: one says no digit before payment, the other allows the first digit. This design assumes fully sealed (no digit, no digit count), which matches the brief's "sealed compatibility score". The file on disk currently reads "`hookView` exposes only the first digit", so the code rule and the brief disagree; the owner should settle it before the card is built.
3. **Orbit board.** Titles only, or ranked? Ranked spreads better and leaks relative scores.
4. **Consent of the second person.** We accept one person's birth date from another. A "remove me" link on every result they are named in would be cheap protection.

---

## 7. Top 10 recommendations, ranked

1. **Build the Verdict Card** (1080 × 1920, safe area y 270–1536, title + one roast line + three fact chips + sealed score) and make the result screen itself look like it.
2. **Make every shared link a "run yours against me" form** with the sharer prefilled, so the viewer needs only their own date and city.
3. **Generate a per-result WhatsApp preview image** (1200 × 630, under 300 KB) with both nicknames and the title.
4. **One unlock opens the result for both people**, and add the ₹25/₹24 split.
5. **Ask "who is this?" first** and let the answer set the card tone, the name-hiding option, and the default share button (WhatsApp 1:1, close friends, or story).
6. **Add safe public modes**: bestie, sibling, celebrity, cricketer.
7. **Launch one campus at a time** and do not pay for reach until one card brings in more than one new result.
8. **Seed through meme pages and an Add Yours template**, in the 7 Jan–14 Feb window, on a ₹1.5–2.5 lakh budget, after getting live rate quotes.
9. **Roman-script regional roasts** (Hinglish first, then Tenglish, Tanglish, Kanglish) with a switch on the result.
10. **Cap the cost of a free result** (cached roast lines, template fallback) and keep every counter and notification real.
