# 04. Conversion and paywall psychology for ₹29–₹69 UPI impulse purchases

Researcher R4, 14 Dec 2026. Scope: how Indian 16–26 year olds pay small amounts, what paywall evidence
actually supports, what the 2023 dark-pattern guidelines ban and how they are now enforced, Razorpay
mobile-web practice, and a recommended monetisation model with an experiment plan.

**How to read the confidence labels**
- **[Strong]** primary data or a peer-reviewed study.
- **[Medium]** large vendor dataset (RevenueCat, Adapty) or vendor documentation. Subscription-app data, mostly
  US/EU, so it transfers to a ₹49 one-time web unlock only loosely.
- **[Thin]** vendor blog without sources, a single case, or my own inference. Treat as a hypothesis to test.

**What I could not find.** No public conversion rate exists for a ₹20–₹99 one-time web unlock in India. Pocket FM,
Kuku, ShareChat/Moj gifting, Instagram subscriptions, Truecaller India, dating-app boosts and Astrotalk's first
chat publish revenue and subscriber totals, not paywall conversion. Every conversion range in section 5 is
therefore my estimate from adjacent benchmarks, and is labelled so.

---

## 1. How Indian Gen Z pays small amounts (2025–2026)

### 1.1 UPI is the default rail, and ₹49 sits in its sweet spot [Strong]
- November 2026: 24.72 billion UPI transactions worth ₹31.13 lakh crore, about 824 million a day, up 21% on the
  year ([Inc42, NPCI data](https://inc42.com/buzz/upi-transactions-fall-2-9-mom-to-24-72-bn-in-november/)).
  Value divided by volume gives an average of roughly ₹1,260 (my arithmetic).
- NPCI's CEO said in September 2026 that 96% of UPI transactions are below ₹2,000
  ([News On AIR](https://newsonair.gov.in/96-of-upi-transactions-below-%e2%82%b92000-and-outside-new-mdr-regime-says-npci-ceo-dilip-asbe/)).
- The planned merchant fee (0.4% on eligible merchant payments above ₹2,000) exempts payments up to ₹2,000 and
  its rollout has slipped ([Inc42](https://inc42.com/buzz/upi-transactions-fall-2-9-mom-to-24-72-bn-in-november/)).
- UPI Lite allows PIN-less payments up to ₹1,000 per transaction from a ₹5,000 on-device balance
  ([PIB factsheet, Aug 2026](https://static.pib.gov.in/WriteReadData/specificdocs/documents/2026/aug/doc2026824968201.pdf)).

**So for AstroApocalypse:** keep every price under ₹100 and UPI-first. ₹29–₹69 is far below the fee threshold and
inside the UPI Lite no-PIN range, so for a Lite user the whole payment is two taps. Do not add cards-first or
wallet-first layouts.

### 1.2 The 16–26 audience can pay by UPI, but not all of it [Strong/Medium]
- A Finance Ministry-commissioned study (10,378 respondents, 15 states) found 66% UPI adoption among
  18–25 year olds; UPI was 57% of all transactions against 38% for cash
  ([The Statesman, Feb 2026](https://www.thestatesman.com/business/greater-gen-z-adoption-near-universal-merchant-acceptance-govt-push-how-upi-overtook-cash-as-indias-top-payment-mode-1503557712.html)).
- NSS Comprehensive Modular Survey: Telecom 2025 (142,065 people): of 15–29 year olds able to bank online, 99.5%
  can do it through UPI; 97.1% of the age group used a mobile phone in the previous three months
  ([Business Standard](https://www.business-standard.com/finance/news/upi-usage-15-29-age-group-india-nss-2025-survey-125052901936_1.html)).
- Lumikai's 2025 consumer survey (about 3,000 adults): 80% use UPI, over two-thirds live outside metros, and
  **33% use astrology apps regularly**
  ([Outlook Money](https://www.outlookmoney.com/banking/majority-of-indians-pay-for-online-content-gaming-leads-in-wallet-share-says-lumikai)).
- super.money's 2025 report (72% of its users under 30): about 74% make more than 50 payments a month and 76% of
  payments are under ₹2,000
  ([Outlook Money](https://www.outlookmoney.com/personal-finance/gen-z-leads-high-frequency-small-value-digital-payments-says-report)).
  This is one app's own user base, so it overstates the general population.

**So for AstroApocalypse:** plan for roughly a third of 18–25 visitors, and most 16–17 year olds, having no UPI of
their own. That makes "someone else pays" a core flow, not an extra: one payment unlocks the result for both
people, and a pay link can be sent to the partner (section 5.4). The 18+ notice and a 16–26 target conflict; the
owner needs to decide whether under-18s are in scope before designing for them.

### 1.3 Indians are paying for apps more, and sachet pricing is the proven entry [Medium]
- India's app consumer spend reached $345 million in Q2 2026, up 35% on the year, the fastest of major markets;
  Sensor Tower credits UPI for cutting payment friction
  ([TechCrunch, Jul 2026](https://techcrunch.com/2026/07/31/india-is-starting-to-pay-for-apps-not-just-download-them/)).
- Micro-dramas: about 100 million monthly users and 17 million paying users in 2025, with average revenue per
  paying user of $15 against $35 for OTT (Lumikai figures via
  [Business Today, Jun 2026](https://businesstoday.in/trending/entertainment/story/can-india-monetise-microdramas-as-the-market-booms-but-profitability-remains-elusive-539568-2026-06-28)).
  That implies roughly 17% of monthly users pay (my arithmetic), but much of it starts as ₹1–₹2 trials on AutoPay.
- Pocket FM's entry point in India was a ₹9 coin pack; revenue grew over 4,000% after it moved to micropayments
  in February 2022, at about 1.5 million transactions a month
  ([afaqs, Sep 2023](https://www.afaqs.com/news/pov/small-payments-big-impact-digital-content-companies-adopt-sachet-culture)).
  WinZO's founder called micro-monetisation "a massive unlock" in the same piece.
- Kuku claims 10 million+ paying subscribers and FY26 revenue of about ₹1,400 crore
  ([Inc42](https://inc42.com/features/indias-first-microdrama-ipo-arrives-but-will-investors-tune-in/)).
- Astrotalk FY26: revenue ₹1,823 crore, 91% from consultations, ad spend 45% of revenue, and the CEO says over 82%
  of monthly revenue comes from existing customers
  ([Open](https://openthemagazine.com/business/astrotalks-1823-crore-question-what-are-people-really-paying-for)).
  Average order is about ₹210, about 65% of revenue is marriage questions, and the core customer is 25–35
  ([Inc42](https://inc42.com/features/can-astrotalk-chart-a-future-beyond-astrology/)).

**So for AstroApocalypse:** ₹49 is about a quarter of one Astrotalk order and aimed at an age band Astrotalk
under-serves, so the price is credible. The lesson from Astrotalk and Pocket FM is that money comes from repeat
buyers: the first ₹49 is an acquisition event, and the model needs a reason to buy again (multi-check pack,
Kalesh Decoder, squad) more than it needs a higher first price.

### 1.4 UPI AutoPay is where the trust damage is; one-time payment is an advantage [Strong]
- AutoPay mandates hit 1.27 billion in November 2025, ten times January 2024
  ([Razorpay blog](https://razorpay.com/blog/mobile-checkout-india-reduce-load-failures/), unsourced figure).
- In February 2026 the RBI asked NPCI to examine a rise in complaints about unauthorised recurring debits and
  mandates that were hard to cancel
  ([Angel One, citing Mint](https://www.angelone.in/news/market-updates/rbi-asks-npci-to-review-rise-in-upi-autopay-debit-complaints-report)).
- Kuku FM and Stage were accused of ₹1–₹2 trials that became ₹149–₹699 auto-debits without clear notice; both
  deny it ([Outlook Money, May 2025](https://www.outlookmoney.com/banking/upi-auto-debit-scam-kuku-fm-stage-paytm-google-pay-phonepe-how-cancel-auto-debit)).
- An astrology app is in the same pattern: a November 2026 complaint describes a failed ₹1 trial that still left
  a ₹699 mandate active
  ([Sikayetvar](https://www.sikayetvar.com/en/reva-personal-ai-astrologer-us/reva-astro-created-an-unauthorized-699-upi-autopay-mandate-after-a-failed-payment)).
  One user's unverified account.
- Razorpay is removing "pay with UPI ID" for new AutoPay registrations after 28 February 2026 under NPCI rules
  ([Razorpay docs](https://razorpay.com/docs/announcements/upi-collect-migration/recurring-payments/standard-checkout.md)).

**So for AstroApocalypse:** launch with one-time payments only. Put "One-time ₹49. No subscription. No auto-debit."
directly under the pay button; in this market that line is a trust signal competitors cannot copy. If Daily
Kalesh ever becomes a subscription, sell it as a prepaid 30-day pass that simply expires, not as a mandate.

### 1.5 What kills a UPI conversion [Medium/Thin]
- **Typing a UPI ID.** Razorpay puts Intent success at 92–95% and Collect 6–15 points lower; Collect adds up to
  30 seconds of ID validation and depends on a notification arriving
  ([Razorpay, Apr 2026](https://razorpay.com/blog/upi-intent-vs-collect-success-rates/)). A second Razorpay page
  gives 85–95% for Intent and 75–85% for Collect
  ([Razorpay](https://razorpay.com/blog/upi-collect-vs-intent-flow-business-guide/)). Vendor numbers, internally
  inconsistent; trust the direction, not the decimals.
- **Bank-side failure.** NPCI's targets are technical declines under 1% and business declines (wrong PIN, low
  balance, limits) under 5%
  ([ProductGrowth, citing NPCI circulars](https://productgrowth.in/insights/fintech/upi-payment-success-rates/)).
- **App switching and lost return.** Razorpay names unresolved deep links, slow app launch and lost callbacks as
  the Intent failure points, and recommends status polling over trusting the callback
  ([Razorpay](https://razorpay.com/blog/mobile-checkout-india-reduce-load-failures/)).
- **Forced sign-up and slow pages.** Razorpay attributes 26% of Indian mobile checkout drop-offs to forced account
  creation and says a one-second delay can cut mobile conversion by up to 20%
  ([Razorpay, Apr 2026](https://razorpay.com/blog/mobile-optimized-checkout-flows/)). Unsourced vendor figures.
- **Social in-app browsers.** Razorpay's FAQ says Instagram and Facebook browsers show only UPI Intent and cards
  ([Razorpay docs](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/troubleshooting-faqs.md)).
  Custom app links fire there only on an explicit user tap, and fail with an error if the app is missing
  ([Airbridge](https://www.airbridge.io/en/blog/deep-link-opened-in-social-app-browser-what-breaks)).

**So for AstroApocalypse:** most traffic will arrive inside Instagram, WhatsApp and Snapchat browsers, where the
page can be reloaded or killed while the user is in their UPI app. Treat the return trip as the main engineering
risk in the funnel (section 4.2), and log payment success by browser type from day one.

---

## 2. Paywall design: what the evidence supports

### 2.1 Curiosity gaps work, but only when the gap is specific and the news is not expected to be bad [Strong]
- Golman and Loewenstein: curiosity rises when a question is activated and the answer is known to exist, and
  rises further with salience and importance. Their example: curiosity climbs from test "taken" to "scored" to
  someone visibly holding the score
  ([CMU working paper, 2014](https://www.cmu.edu/dietrich/sds/docs/golman/golman_loewenstein_curiosity.pdf)).
- The same paper documents information avoidance: people seek information they expect to be good and avoid
  information they expect to be bad (the "ostrich effect").
- It also predicts that satisfied curiosity is less rewarding than anticipated, because the question loses
  importance once answered.
- Hsee and Ruan found across four experiments that people resolve uncertainty even when they expect a negative
  result ([Psychological Science, 2016](https://iro.uiowa.edu/esploro/outputs/journalArticle/The-Pandora-Effect-The-Power-and/9984380412002771)).
- Buell and Norton's labour-illusion result (already used in `docs/ux-research.md`) is the "scored" step: showing
  the computation makes the user believe the answer exists.

**So for AstroApocalypse:**
1. Make the sealed score a visible, finished object ("Your score is computed. It is out of 36."), not a vague
   promise of a report.
2. The current hook shows the first digit and the digit count. For a score out of 36 that leaks the outcome: "1?"
   or a single digit tells the user it is below the traditional 18 threshold, which the avoidance research says
   can suppress purchase, while "3?" removes most of the suspense. This is the first thing to A/B test
   (section 6), and it needs an owner decision because project rule 2 fixes what the browser may receive.
3. Because resolved curiosity disappoints, the paid screen must deliver more than a number: the breakdown, the
   roast, the fight forecast and a share card, in that order, within the first ten seconds.

### 2.2 "Blurred result" is standard practice, but nobody publishes its lift [Thin]
- Nebula's web funnel shows a preview and locks the key parts; FunnelFox's explanation is that the user already
  believes the result exists. The same funnels pair it with countdown timers and exit discounts
  ([FunnelFox, 2026](https://blog.funnelfox.com/web2app-funnel-patterns-2026/)). No conversion data is given.
- Nebula also uses an unverified rarity claim ("Only 3% of users have Starseed marks"), per the same teardown.

**So for AstroApocalypse:** keep the locked-sections list with real section names, and lock real content, never
placeholder blur over lorem text (that would be bait and switch). Skip the timer and exit-discount half of the
Nebula pattern: a recurring 24-hour countdown is exactly what the CCPA penalised in 2026 (section 3.3). Any rarity
line must be computed from the real distribution ("scores of 30+ appear in X% of our checks").

### 2.3 Hard gate versus free value first [Medium]
- RevenueCat 2026 (115,000+ apps): hard paywalls convert a median 10.7% by day 35 against 2.1% for freemium;
  revenue per install at day 60 is $3.09 against $0.38
  ([RevenueCat](https://www.revenuecat.com/blog/growth/subscription-app-trends-benchmarks-2026.md)).
- Hard paywalls also refund more: 5.8% median against 3.4%
  ([Airbridge, citing RevenueCat 2025](https://www.airbridge.io/en/blog/hard-paywall-vs-freemium-2026)).
- Adapty 2026: 60% of buyers purchase on the first paywall view and 93% of first purchases happen on install day;
  paywalls shown at onboarding convert 0.85% of views against 0.23% for later ones
  ([Adapty](https://adapty.io/blog/markdown/paywall-optimization-tests.md)).
- Web paywalls convert about 1.10% of views against 1.60% in-app
  ([Adapty](https://adapty.io/blog/markdown/high-performing-paywall-2026.md)).

**So for AstroApocalypse:** a hard gate is wrong here because the free roast is the viral payload; a gated app has
nothing to share. But the timing lesson transfers: the buy decision happens in the first session, on the first
view. Show the paywall in the same scroll as the free roast, at the peak of curiosity, and do not count on
"come back later" traffic. The partner opening the challenge link is the realistic second paywall view.

### 2.4 Anchoring and decoys: weaker than the folklore [Strong]
- The decoy effect averaged about 9 points in the 1982 lab study using abstract numeric choices. Frederick, Lee
  and Baskin (2014) found it largely absent with realistic stimuli; Yang and Lynn (2014) got a reliable effect in
  11 of 91 attempts ([review](https://atticusli.com/replication-crisis/decoy-effect-asymmetric-dominance/)).
- Adapty: tests that add or change the number of plans raise lifetime value 57% of the time; price tests 45.5%
  (and raise conversion only 28%); visual-or-copy-only tests 35%, the lowest
  ([Adapty](https://adapty.io/blog/markdown/high-performing-paywall-2026.md)).
- 62% of the top 100 iOS paywalls show two plans
  ([Adapty](https://adapty.io/blog/markdown/paywall-optimization-tests.md)).

**So for AstroApocalypse:** do not build a ₹29/₹49/₹69 "decoy ladder" and expect it to steer people. Today those
three prices are three different products (one chart, one match, three people), so shown together on a match
paywall they read as confusion, not as tiers. Show two options that do the same job at two depths (section 5.2).
A truthful anchor exists without inventing a "regular price": the bundle's parts are genuinely sold separately.

### 2.5 Tiered versus single price [Medium]
Covered by the plan-count data above. Offer structure moves revenue more often than colour or wording, so
structural tests come first. No India-specific data exists.

**So for AstroApocalypse:** first structural test is one option (₹49) against two options (₹49 and a ₹69 bundle).
Measure revenue per result view, not plan mix.

### 2.6 Pay what you want: do not use it [Strong]
- Gneezy and colleagues' tour-boat experiment: 64% bought a photo at a fixed $5, 55% under pay-what-you-want (with
  an average payment of $6.43), 23% at $15. Fewer people bought under free choice than at the low fixed price
  ([PNAS, 2012](https://pmc.ncbi.nlm.nih.gov/articles/PMC3358869)).
- The authors' explanation is self-image: paying little feels bad, so some people skip the purchase.
- In their theme-park study (over 54,000 riders) adding a charity share halved the purchase rate.

**So for AstroApocalypse:** fixed prices only. A slider adds a decision and an identity cost to a ₹49 impulse.

### 2.7 Gifting and "one payment unlocks for both" [Thin]
I found no controlled study of a gift option on a low-priced digital unlock. What is solid is the structural
fact from 1.2 (a meaningful share of the audience cannot pay) and one platform rule: NPCI ended person-to-person
collect requests on 1 October 2025
([Outlook Business](https://www.outlookbusiness.com/news/npci-to-stop-upi-p2p-collect-requests-from-oct-1-to-combat-fraud)),
so a user can no longer "request ₹49" from a partner inside a UPI app.

**So for AstroApocalypse:** the unlock already belongs to the scan, not the device, so say it: "One payment
unlocks it for both of you." Add "Send to [nickname] to pay": a share link to the same scan's paywall, opened by
the partner on their own phone. That replaces the dead collect request and doubles as the viral loop.

### 2.8 Group buying and splits [Medium, weak transfer]
- A field experiment at an Asian grocery retailer on WeChat: customers who earned discounts by inviting friends
  generated 82% more sales and 29% more profit than regular pricing, and beat an equivalent plain discount.
  Participants rated the friend-earned discount as far more credible (6.11 against 3.05 on a 7-point scale)
  ([Gao et al., Information Systems Research 2022](https://ceibs.edu/sites/portal.prod1.dpmgr.ceibs.edu/files/2022%20ISR%20Social%20Pricing.pdf)).
- Limits: existing customers, groceries, strangers grouped by the firm, a one-hour link expiry.

**So for AstroApocalypse:** a discount the user earns through friends is more believable than one we hand out,
which fits the PRD's referral credit. For the squad of three, "₹23 each" is honest framing of ₹69, but an actual
three-way split means three ₹23 orders and a stuck state if one person never pays. Ship squad as one payer first;
test a real chip-in flow only if squad demand shows up.

### 2.9 Money-back guarantees [Medium/Thin]
- A meta-analysis of 21 studies found more generous return windows raised purchases without raising returns; that
  is physical retail
  ([RevenueCat summary of Janakiraman et al., 2016](https://www.revenuecat.com/blog/growth/money-back-guarantee.md)).
- The same article reports Reading.com's conversion fell when a guarantee replaced a free trial, and lists low
  price points and no paid acquisition as cases where a guarantee is not worth it.
- Razorpay: late-authorised payments are under 0.5% of payments, and uncaptured ones auto-refund within five
  working days ([Razorpay docs](https://razorpay.com/docs/payments/payments/late-authorisation/handle.md)).

**So for AstroApocalypse:** the fear at ₹49 is "money gone, nothing unlocked", not "I will regret this". Promise the
thing that is true and cheap: "Money debited but report locked? It unlocks automatically, or you get an automatic
refund." A "didn't laugh, get a refund" guarantee is a later test, with refund rate as the guardrail.

### 2.10 Legal social proof [Medium]
- 27% of top-app paywalls show social proof; where it won an A/B test it lifted conversion 10–30%
  ([Adapty](https://adapty.io/blog/markdown/paywall-optimization-tests.md)). "Where it won" is survivor data.
- The CCPA's position after the 2026 orders: scarcity and popularity claims must be backed by verifiable, current
  evidence ([Bar and Bench](https://www.barandbench.com/law-firms/view-point/from-nudge-to-notice-what-indias-dark-pattern-orders-mean-for-digital-business)).

**So for AstroApocalypse:** keep the real-count rule and make counts specific and dated: "4,312 pairs unlocked
this week", straight from the database, hidden below a floor. Add distribution facts only we can compute ("the
most common score this month is 21"). Never label a plan "most popular" unless the query says so.

### 2.11 Animation and visuals [Medium]
In winning tests, animation and stronger visuals raised revenue per user 16–34%; yet visual-only tests win least
often ([Adapty](https://adapty.io/blog/markdown/paywall-optimization-tests.md)).

**So for AstroApocalypse:** animate the seal and the reveal, since they carry the curiosity gap, but do not expect
polish alone to rescue a weak offer. Fix the offer structure first.

---

## 3. India's dark-pattern rules and how they are enforced

### 3.1 The rule [Strong]
The Guidelines for Prevention and Regulation of Dark Patterns were notified by the CCPA on 30 November 2023 under
section 18 of the Consumer Protection Act, 2019
([PIB](https://pib.gov.in/PressReleasePage.aspx?PRID=1983994)). They apply to every platform systematically
offering goods or services in India, and to advertisers and sellers, including foreign ones
([JSA summary](https://jsalaw.com/wp-content/uploads/2023/12/JSA-Prism-Consumer-Protection-Guidelines-for-Prevention-and-Regulation-of-Dark-Patterns-20233-Final.pdf)).
A ₹49 web app is covered.

### 3.2 The 13 banned patterns, mapped to this product
Definitions paraphrased from the [JSA](https://jsalaw.com/wp-content/uploads/2023/12/JSA-Prism-Consumer-Protection-Guidelines-for-Prevention-and-Regulation-of-Dark-Patterns-20233-Final.pdf)
and [AZB](https://www.azbpartners.com/bank/a-new-dawn-for-dark-patterns/) summaries of Annexure 1.

| # | Pattern | What it bans | Where AstroApocalypse could trip | Rule to build |
|---|---|---|---|---|
| 1 | False urgency | Fake scarcity, fake popularity, made-up deadlines | Countdown on the paywall, "37 people viewing", "offer ends tonight" | No timers. Counts from the database only. The 30-day data deletion is a true date: state it once as a privacy fact, never beside the pay button |
| 2 | Basket sneaking | Adding items or charges without consent, including pre-ticked boxes | Pre-ticked "add Rashi Roast ₹29", auto-selecting the ₹69 option | Nothing pre-added. Default selection is the product the user came for |
| 3 | Confirm shaming | Fear, shame, ridicule or guilt to push a purchase | **Highest risk: the brand voice is a roast.** A decline link like "No, I'm scared of the truth" | Roast the charts, never the decision. Decline text is neutral: "No thanks" |
| 4 | Forced action | Requiring unrelated purchases, sign-ups or unneeded personal data | Demanding a phone number or contacts to see the free roast; "share with 3 friends" as the only way forward | No login, no phone. Sharing-for-credit is an optional alternative to paying |
| 5 | Subscription trap | Hard cancellation; payment details demanded for a "free" trial | A ₹1 trial on AutoPay | One-time payments only |
| 6 | Interface interference | Highlighting some options while obscuring others | Faint grey close button; red/green colouring that steers | Close and decline are as visible and tappable as pay |
| 7 | Bait and switch | Advertising one outcome and delivering another | **Ads or landing copy saying "free compatibility score" when the score is paid** | Say "free roast, score from ₹49" before birth details are entered |
| 8 | Drip pricing | Revealing price elements late; "free" that needs payment to continue | Fees or GST added at checkout | ₹49 is the amount debited, taxes included, shown on the button |
| 9 | Disguised advertisement | Ads dressed as organic content | Paid creator posts or rewarded shares with no disclosure | Paid posts carry an ad label |
| 10 | Nagging | Repeated requests and interruptions | Re-popping the paywall, repeated install or notification prompts | Paywall sits in the page; any prompt appears once and can be dismissed for good |
| 11 | Trick question | Confusing wording, double negatives | Consent or decline wording that is not a plain yes or no | Plain "Unlock for ₹49" and "No thanks" |
| 12 | SaaS billing | Silent recurring charges; trial converting without notice | Any future subscription | None at launch |
| 13 | Rogue malware | Scareware | Not applicable | None |

### 3.3 Enforcement 2025–2026: this is no longer advisory [Strong]
- 7 June 2025: the CCPA advised all e-commerce platforms to self-audit within three months and file
  self-declarations, and set up a Joint Working Group to find violations
  ([PIB](https://pib.gov.in/PressReleasePage.aspx?PRID=2134765)). 26 platforms had filed by November 2025
  ([Bar and Bench](https://www.barandbench.com/law-firms/view-point/from-nudge-to-notice-what-indias-dark-pattern-orders-mean-for-digital-business)).
- 2026 penalties disclosed to Parliament: Zepto ₹7 lakh (drip pricing, auto-added membership), PhysicsWallah
  ₹5 lakh, a coaching site ₹3 lakh, FirstCry ₹2 lakh, PharmEasy, McAfee and SpiceJet ₹1 lakh each; about ₹20 lakh
  collected in total
  ([Business Standard, Aug 2026](https://www.business-standard.com/industry/news/ccpa-fines-indigo-zepto-bookmyshow-dark-patterns-quick-commerce-penalty-126080600580_1.html)).
  Rapido was separately fined ₹10 lakh
  ([LiveLaw, Sep 2026](https://www.livelaw.in/lawschool/articles/when-interface-persuades-rapido-dark-patterns-consumer-protection-551814)).
- What was actually punished, which is the useful part:
  - a **pre-selected ₹10 donation** on a ₹29,999 course (PhysicsWallah, order of 1 June 2026)
    ([SpicyIP](https://spicyip.com/2026/07/small-fines-big-platforms-the-ccpa-on-physicswallah-mcafee-and-the-cost-of-getting-caught-part-i.html));
  - a decline button reading **"Accept risk"** next to a grey close icon (McAfee, 20 May 2026), same source;
  - **"No I will take risk"** as an opt-out (IndiGo, changed without a disclosed fine);
  - a **recurring 24-hour countdown** (coaching platform);
  - **red for paying less, green for paying more**, plus a line implying a worse outcome if you decline (Rapido).
- Two principles from the orders: fixing the interface after a notice does not erase liability, and the CCPA
  reviews the whole journey, not single labels (Bar and Bench, above).
- Fines are small, and SpicyIP notes the orders do not explain why some firms were fined and others not. Nothing
  found on enforcement against very small operators. The practical exposure for a viral consumer app is a
  screenshot going around, more than the fine.

**So for AstroApocalypse:** three specific traps given this product's tone. First, humour on the decline path:
funny copy belongs on the result, and the "No thanks" link stays plain. Second, colour: do not make the low-score
state red and the pay button the cure. Third, the ad-to-landing promise: any reel or ad must say the roast is
free and the score is paid.

### 3.4 Persuasive and compliant
| Banned move | Legal move that does the same job |
|---|---|
| Fake timer | A true, finished object: "Your score is computed and sealed" |
| "37 viewing now" | Dated real count: "4,312 pairs unlocked this week" |
| Strikethrough fake price | Real sum of parts: "Bought separately: ₹107" |
| Shaming decline | Curiosity framing on the offer itself; neutral decline |
| ₹1 trial into auto-debit | "One-time. No auto-debit." as the headline trust line |
| Pre-ticked add-on | Post-purchase offer on the paid screen, opt-in, one tap |

---

## 4. Razorpay on mobile web

### 4.1 Intent, Collect, QR: the choice has been made for us [Strong]
- Razorpay is disabling UPI Collect (typing a UPI ID) on Standard Checkout after 28 February 2026 for desktop and
  Android; iOS apps and iOS mobile web keep it for now
  ([Razorpay docs](https://razorpay.com/docs/announcements/upi-collect-migration/recurring-payments/standard-checkout.md)).
  The page frames NPCI's rule around AutoPay registration; confirm one-time behaviour on your own account.
- Mobile web gets Intent, plus QR if support enables it. Desktop gets QR only.
- Intent on mobile web works on Android and iOS for Standard Checkout and Payment Links. Android lists ten apps;
  iOS lists five (Google Pay, PhonePe, CRED, Paytm, BHIM). Top apps are shown **even if not installed**
  ([Razorpay docs](https://razorpay.com/docs/payments/payment-methods/upi/upi-intent.md)).
- Android is about 95% of Indian mobile web traffic
  ([Razorpay blog](https://razorpay.com/blog/mobile-checkout-india-reduce-load-failures/), unsourced).

**So for AstroApocalypse:**
- Mobile: Intent first, with the user's likely app on top.
- Ask Razorpay support to enable QR on mobile web: it is the fallback when a tapped app is not installed, and it
  lets a friend's phone pay.
- Desktop: show the QR at once with "scan with any UPI app".
- Test on a real iPhone inside Instagram: iOS has fewer apps and different link handling.

### 4.2 The return-from-UPI-app problem [Strong]
- Razorpay's own guidance: the browser callback is a hint that never fires if the tab closes; fulfil on the
  `payment.captured` or `order.paid` webhook, and reconcile orders still unpaid by fetching their payments
  ([Razorpay docs](https://razorpay.com/docs/payments/payment-gateway/payment-status-recovery.md)).
- Payment attempts time out between 3 and 15 minutes
  ([Razorpay FAQ](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/troubleshooting-faqs.md)).
- Late authorisations are under 0.5% of payments
  ([Razorpay docs](https://razorpay.com/docs/payments/payments/late-authorisation/handle.md)).
- One blog suggests a status check at 45 seconds and giving up at 3 minutes
  ([ProductGrowth](https://productgrowth.in/insights/fintech/upi-payment-success-rates/)); unsourced.

The repo already has a webhook, a verify route and a status route. What the research adds:

**So for AstroApocalypse:**
1. Before opening checkout, put the order in the URL and local storage, so a reloaded or restored tab knows a
   payment is in flight.
2. On `visibilitychange` and on page load, call the status route and keep polling with growing gaps for about
   three minutes. Show "Checking your payment…" with the UPI app name, not a blank paywall.
3. Unlock belongs to the scan link. Tell the user on the paywall and the success screen: "This link is your
   receipt. Open it anywhere."
4. A visible "I paid, it's still locked" button that re-runs reconciliation and states the auto-refund rule.
5. Auto-capture on, so nothing sits authorised; run a reconcile job for orders still open after 15 minutes.
6. Set `callback_url` as well as the handler, which Razorpay names as the fallback where the pop-up cannot open.

### 4.3 Magic Checkout and Payment Links [Strong]
- Magic Checkout is built around cash on delivery, saved addresses and return-risk screening, and must be
  activated on request ([Razorpay docs](https://razorpay.com/docs/payments/magic-checkout.md)).
- Payment Links support UPI Intent on mobile web (UPI Intent doc above).

**So for AstroApocalypse:** skip Magic Checkout; none of its benefits apply to a digital unlock with no address.
For "send to partner to pay", link to our own paywall for that scan (price stays server-side, the roast is the
landing page) instead of a bare Razorpay Payment Link.

### 4.4 What Indian D2C checkout advice says, and what transfers [Thin]
Razorpay's guidance: no forced account, primary action in the bottom 40% of the screen, 44px targets, payment
marks near the button, one-tap retry that keeps state
([Razorpay](https://razorpay.com/blog/mobile-optimized-checkout-flows/)). Cashfree adds WhatsApp reminders with a
direct pay link for abandoned payments
([Cashfree](https://www.cashfree.com/blog/reduce-checkout-drop-offs-indian-d2c)). I found no first-hand D2C
teardown with numbers.

**So for AstroApocalypse:** the existing choices (no login, sticky bottom bar, UPI marks) match. We hold no phone
number, so there is no reminder channel; the partner share link is the only honest recovery path. On a failed
payment, return to the paywall with the selection intact and one "Try again" button.

---

## 5. Recommended monetisation model

### 5.1 Free
- Full roast of both charts, the signs and nakshatras, two or three teaser lines.
- Proof the score exists: "computed, sealed, out of 36". Reveal level decided by experiment 1.
- Share card and challenge link, with no payment needed to share.
- Rashi Roast solo and the Last Orbit game stay free: they are reach, not revenue.
- A line before any birth data is entered: "Roast is free. Exact score and full report from ₹49."

### 5.2 Paid: two options per paywall, same job at two depths
| Paywall | Default (selected because it is what they asked for) | Step up |
|---|---|---|
| Match (two people) | **Full Match ₹49**: exact score, 8-part breakdown, love and fight sections, red flags, story mode, share card | **Match + both solo charts ₹69**. Truthful anchor: "bought separately ₹107" (49 + 29 + 29) |
| Solo chart | **My Chart ₹29** | **Chart + one match ₹69** |
| Squad of three | **Squad ₹69**, framed "₹23 each" | none at launch |

- All prices include taxes; the button shows the exact debit.
- "One payment unlocks this for both of you" on every match paywall.
- ₹29 "score only" is deliberately absent: it would resolve the curiosity cheaply and leave the buyer with the
  least satisfying product (2.1). It is an experiment arm, not a default.

### 5.3 Repeat purchase, offered only after the first purchase
- **Crush pack: 3 more matches for ₹99**, shown on the paid report as an opt-in. Prepaid, expires only when used.
- **Kalesh Decoder ₹29** on the paid report's fight section.
- No wallet or coins yet: a coin layer hides rupee prices and adds a step. Revisit once repeat-purchase data exists.
- No subscription at launch (1.4). Daily Kalesh, if monetised later: a prepaid 30-day pass.

### 5.4 Gifting and earning
- **Send to [nickname] to pay**: share link to the same paywall.
- **Gift a check**: after paying, "unlock one for a friend, ₹49", delivered as a link.
- **Earned unlock (test)**: PRD referral credit of ₹10 per friend who completes their own check, capped per PRD
  5.11. Always an alternative to paying, never a condition of the free roast.

### 5.5 Paywall screen structure (mobile, top to bottom, inside the result page)
1. **Sealed score object.** Animated seal, "Computed from both charts. Out of 36." No timer.
2. **Locked sections list** with real names and one real, partly hidden line each.
3. **Two option cards**, default already selected, the step-up showing the real sum-of-parts.
4. **Sticky bottom bar**: "Unlock for ₹49" plus UPI app marks.
5. **Trust line under the button**: "One-time. No subscription. No auto-debit. Unlocks for both of you."
6. **Recovery line**: "Money debited but still locked? It unlocks automatically or is refunded automatically."
7. **Real count**, only above the floor: "N pairs unlocked this week."
8. **Secondary actions at equal visual weight**: "Send to [nickname] to pay" and "No thanks, share the roast".
9. "For entertainment only" and the 18+ notice.

### 5.6 Copy principles
1. Sell the finished object, not a feature list: "Your score is sealed", not "Get premium insights".
2. One number on the button, the same number the bank will show.
3. Jokes go on the result. The offer and the decline are plain.
4. Every claim is checkable: counts carry a time window, anchors are real prices.
5. Say the negative promises out loud: no subscription, no auto-debit, no login.
6. Never preview the verdict's direction in the pitch ("you two might be doomed") : it is both an outcome claim
   and a trigger for information avoidance.
7. Everyday comparison is fine ("less than a chai and samosa"); invented "regular price" is not.

### 5.7 Expected conversion: my estimates, not benchmarks
No public benchmark fits (see the note at the top). Anchors used: freemium median 2.1% and web paywall views
converting about 1.1% for subscriptions costing far more than ₹49; micro-drama's roughly 17% paying share at
₹1–₹2 entry; Intent success of 85–95%.

| Stage | Low | Base | High | Basis |
|---|---|---|---|---|
| Landing visitor completes a check | 25% | 40% | 55% | Estimate; no source |
| Result viewer taps pay | 3% | 6% | 12% | Estimate; above subscription paywalls because price is tiny and one-time |
| Pay tap becomes captured payment (mobile web, in-app browsers included) | 60% | 75% | 88% | Below Razorpay's 85–95% Intent figure to allow for abandoned app switches and lost returns |
| **Result viewer pays** | **about 2%** | **about 4.5%** | **about 10%** | Product of the two rows above |
| Step-up share of payers (₹69) | 10% | 20% | 30% | Estimate |
| Buyers who buy again within 30 days | 5% | 12% | 25% | Estimate |

At the base case, 1,000 result views give about 45 payments and roughly ₹2,400 before fees and tax. Challenge-link
recipients (the partner) should convert above cold visitors; measure them as a separate cohort. Replace this
table with real numbers after the first 5,000 result views.

---

## 6. Experiment plan

**Ground rules**
- Primary metric: **captured revenue per result view**. Guardrails: payment success rate, refund rate, share rate.
- Assign by scan id on the server; a user must never see two prices for the same scan.
- Sample size: at a 3% baseline, detecting a 30% relative lift needs roughly 5,800 result views per arm; a 50%
  lift needs about 2,600 (two-sided 5%, 80% power, my calculation). Until traffic passes about 12,000 result
  views a week, run one test at a time and look for large effects only.
- Every arm must pass section 3.2 on its own. No test arm uses a timer, a fake count or a shaming decline.

**Step 0, before any test: instrumentation**
Events for result view, paywall in view, option selected, pay tap, checkout opened, UPI app chosen, return
detected, captured, failed, recovered-by-poll, refunded. Dimensions: browser (Instagram, WhatsApp, Snapchat,
Chrome, Safari), OS, entry source (cold or challenge link), score band, first-digit value shown.

| # | Test | Arms | Why first | Evidence |
|---|---|---|---|---|
| 1 | Reveal level | (a) fully sealed, (b) first digit as today, (c) sealed plus a real distribution fact | Cheapest change with the largest theoretical effect; also check conversion by score band inside arm (b) | 2.1 |
| 2 | Option count | (a) ₹49 only, (b) ₹49 and ₹69 bundle | Structural tests win most often | 2.4, 2.5 |
| 3 | Price point | ₹39 / ₹49 / ₹59 for Full Match | Price tests win on revenue under half the time, so run after structure | 2.4 |
| 4 | Paid-by-partner | "Send to [nickname] to pay" shown or hidden | Tests the non-UPI-holder hypothesis from 1.2 | 1.2, 2.7 |
| 5 | Trust block | Recovery and no-auto-debit lines shown or hidden | Isolates trust copy from design | 1.4, 2.9 |
| 6 | Real count | Dated database count shown or hidden (only once above the floor) | Survivor-biased evidence; verify locally | 2.10 |
| 7 | Earned unlock | Referral credit path shown or hidden | Watch cannibalisation of paid unlocks against new checks created | 2.8 |
| 8 | Guarantee | "Didn't laugh? Refund in one tap" against no guarantee | Last, because refunds cost the gateway fee | 2.9 |
| 9 | ₹29 score-only arm | Add as a third option | Risky for satisfaction; only with share rate and repeat rate as guardrails | 2.1 |

Not worth testing: pay-what-you-want (2.6), countdowns and exit discounts (3.3), Magic Checkout (4.3).

---

## 7. Top 10 recommendations, ranked

1. **Harden the return from the UPI app** (order in URL, poll on return, link-as-receipt, "I paid, still locked"
   button, reconcile job). This is the most likely place real money is lost, especially inside Instagram.
2. **One-time payment only, and say so under the button**: "No subscription. No auto-debit." AutoPay distrust in
   India is documented and current.
3. **Disclose the paywall before birth details are entered** ("roast free, score from ₹49") and in every ad.
   This removes the bait-and-switch and drip-pricing exposure in one line.
4. **Keep the decline path plain.** The roast voice is the product's biggest confirm-shaming risk; the 2026
   orders turned on exactly this kind of wording.
5. **A/B test the reveal level first** (sealed, first digit, sealed plus distribution fact). The first digit of a
   score out of 36 tells users whether the news is bad, and people avoid bad news.
6. **Two options per paywall, not three**: ₹49 default and a ₹69 bundle with a real sum-of-parts anchor. Stop
   showing ₹29/₹49/₹69 as if they were tiers of one product.
7. **Make "someone else pays" a first-class flow**: one payment unlocks for both, plus a send-to-partner link.
   About a third of 18–25s have no UPI, and peer collect requests no longer exist.
8. **Build the repeat purchase before raising any price**: 3-match crush pack at ₹99 and Kalesh Decoder at ₹29,
   offered opt-in after the first purchase.
9. **Ask Razorpay to enable QR on mobile web and show QR at once on desktop**; Collect is going away and listed
   apps may not be installed.
10. **Instrument by browser, source and score band before testing anything**, judge tests on revenue per result
    view, and run one test at a time until traffic supports more.

---

## Notes on method and gaps
- 33 web searches and about 55 page reads on 14 Dec 2026; the search allowance then ran out, so the following
  stayed unresearched: Gen Z spend on astrology apps specifically, UPI Circle for under-18s, ASCI rules for
  rewarded or paid shares, and Razorpay's current fee on sub-₹100 payments (check the dashboard).
- Vendor pages (Razorpay, Adapty, RevenueCat, Cashfree) sell the thing they measure. Razorpay's Intent success
  figure appears as 92–95%, about 98% and 85–95% across its own pages.
- Several pages were read from stored copies dated October to December 2026.
- Current code shows the first digit and digit count before payment (`src/components/check/lib.ts`,
  `ResultParts.tsx`). Experiment 1 changes that and needs the owner's sign-off on project rule 2.
