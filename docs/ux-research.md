# UX / conversion research (Dec 2026)

Short notes behind the funnel redesign (landing → input → free hook → paywall → paid report → share).
Rule we kept throughout: honest persuasion only. No fake urgency, counters, reviews or hidden costs.

## Findings

| Source | What it says | Decision we made |
|---|---|---|
| Buell & Norton, *The Labor Illusion* (Management Science 2011) [link](https://econpapers.repec.org/RePEc:inm:ormnsc:v:57:y:2011:i:9:p:1564-1579) | Showing the work being done during a wait raises perceived value, even with identical results. | A 2-4s "reading your stars" reveal after submit that steps through **real computed facts** (each person's Moon rashi, nakshatra, Venus/Mars signs, "matching 8 kootas"). Runs once per scan (sessionStorage), skippable, instant with reduced motion. |
| The Pattern teardown, screensdesign [link](https://screensdesign.com/apps/the-pattern/) | Teaser insight cards with "Go Deeper" locks; paywall appears in-flow, not as a cold wall. | Hook shows real value first (signs, roasts, teaser lines), then a "what you get for ₹49" list where every section name is visible and locked, plus a blurred preview line. |
| RevenueCat, paywall conversion boosters [link](https://www.revenuecat.com/blog/growth/paywall-conversion-boosters.md) | Plain-language benefits, subtle motion on the CTA, everyday price comparisons, feature value > price. | Paywall card lists concrete deliverables, says "less than a cutting chai + samosa", one honest price, gentle CTA shimmer (off under reduced motion). We skipped "regular price" anchors because we have no regular price, so it would be fake. |
| Razorpay, mobile-optimised checkout [link](https://razorpay.com/blog/mobile-optimized-checkout-flows/) | UPI Intent beats Collect; no forced sign-up; primary actions in bottom 40% of screen; 44px+ targets; trust logos near pay. | Keep no-login, UPI-first Razorpay config. Sticky bottom unlock bar (thumb zone), 48px buttons, UPI app names + "No subscription, no auto-renew" next to the button. |
| Spotify Wrapped analysis, UX Collective [link](https://uxdesign.cc/why-is-spotify-wrapped-so-popular-5c503e79a3ee) | Personal data told as a story, identity/archetype framing, built for sharing. | Paid report gets a full-screen tap-through **Story mode** (score → 8 kootas → love → fights → red flags → verdict → share slide) plus the normal scroll report. Last slide is the share step. |
| web.dev, sharing files [link](https://web.dev/articles/files/share-files) and MDN `navigator.share` [link](https://developer.mozilla.org/docs/Web/API/Navigator/share) | Check `canShare({files})`, call share from a tap; fall back to download. | ShareBar keeps share-sheet-with-image + download fallback, with a tip to add the link sticker (web can't deep-link Stories). Challenge link is `${origin}/c/${scanId}`. |
| CCPA Guidelines for Prevention and Regulation of Dark Patterns 2023, summary by Legal500 [link](https://www.legal500.com/intelligence/india/consumer-protection/dark-patterns-in-india) | Bans false urgency, basket sneaking, drip pricing, forced action, nagging, interface interference, etc. | No timers, no "X people viewing", no pre-ticked add-ons; price shown in full on every CTA; PWA install prompt shown once, after the report, and dismissible forever; social proof only from real DB counts (`Stats`, hidden below 100). |

## Other decisions
- Header nav (logo + compact menu) links the parallel features: /roast, /decode, /squad, /daily, /quest, /me.
- Landing gets a feature grid so non-couple visitors (squads, roast people) still find a door.
- After payment: count-up score, CSS confetti burst (no packages), verdict, then "Play story mode".
- PWA install prompt via `beforeinstallprompt`, only after a report is viewed (value delivered first).
- Mobile: tested at 390×844, tap targets ≥44px, `aria-label`s on icon buttons, `prefers-reduced-motion` disables animations.
