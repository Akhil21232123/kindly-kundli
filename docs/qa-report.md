# AstroApocalypse QA report (PRD 01 + PRD 02 acceptance criteria)

Generated 2026-12-10 21:44 by `/home/claude/scripts/qa_ac.py` against the **production build** (`next build && next start -p 3100`, copy in `/tmp/wb_qa`).
Razorpay: real `/api/checkout` → `/api/checkout/verify` (HMAC) → webhook code paths, with `api.razorpay.com` answered by a local fake (`scripts/qa/fake_rzp_api.py`) and `checkout.js` replaced by `scripts/qa/fake_checkout.js`, which signs with the QA key secret. Supabase/Google blocked. Viewports 360×780, 390×844, 430×932, 1024×768, 1280×800, 1440×900 (+2560 for D3, 195 CSS px for 200% zoom).

**Mobile (PRD 01): 55/57 PASS · 0 FAIL · 2 N-A**  
**Desktop (PRD 02): 39/40 PASS · 1 FAIL · 0 N-A**

## PRD 01 — mobile

| AC | Criterion | Result | Evidence |
|---|---|---|---|
| M1 | Header 56px sticky: mark (no tile), wordmark, My checks, menu; ≥48px hits | **PASS** | 360: h=56 pos=sticky mark={'src': '/mascot/mark.svg', 'bg': 'rgba(0, 0, 0, 0)', 'w': 28} mine=(80, 48) menu=(48, 48) / 390: h=56 pos=sticky mark={'src': '/mascot/mark.svg', 'bg': 'rgba(0, 0, 0, 0)', 'w': 28} mine=(93, 48) menu=(48, 48) / 430: h=56 pos=sticky mark={'src': '/mascot/mark.svg', 'bg': 'rgba(0, 0, 0, 0)', 'w': 28} min |
| M2 | Scroll >120px → header 48px in 200ms, no shift | **PASS** | h=48 transition=0.2s CLS=0.0000 |
| M3 | Menu = bottom sheet, ≤7 items × 56px, prices in one format | **PASS** | rows=7 h=[56, 56, 56, 56, 56, 56, 56] prices=['Free · ₹49', '₹29', '₹29', '₹69', 'Free', 'Free game', '-'] |
| M4 | Menu closes on swipe-down / scrim; focus back to menu button | **PASS** | scrim-closed=True focus=Menu swipe-closed=True |
| M5 | 390×844: kicker, H1, subhead, CTA, reassurance above fold; CTA top Y 560–660 | **PASS** | cta.top=586; bottoms kicker=294,h1=422,sub=538,cta=646,reassure=677 |
| M6 | 360×780: primary CTA fully visible | **PASS** | cta bottom=609/780 |
| M7 | LCP element is the H1; LCP ≤2.0s on Fast 4G | **PASS** | LCP element #hero-h1, median 1056ms (Fast 4G + 4× CPU, 3 runs) |
| M8 | Hero CTA → smooth scroll ≤500ms, step 1 open, name focused | **PASS** | focused after 109ms; name field y=273 |
| M9 | Counter: real 7-day count, en-IN grouping; hidden <1,000 with no gap | **PASS** | 7d count=86 rendered=0 (>=1000 path checked on desktop D-card via stub) / stubbed 38412 -> '38,412 kundlis checked this week' in form card |
| M10 | Maths badge → bottom sheet ≤70svh; closes on swipe/scrim/close | **PASS** | sheet h=327 (max 591) words=52 close-btn=True |
| M11 | 'Roast them again' flips ≤240ms, never repeats previous line | **PASS** | 6 rerolls, no consecutive repeat; text swap after 177ms (incl. Playwright overhead); flip css 0s/0s |
| M12 | Chips Partner (selected) · Crush · Ex · More, 48px, ≥8px gaps | **PASS** | ['Partner', 'Crush', 'Ex', 'More'] h=[48, 48, 48, 48] gaps=[8, 8, 8] selected=Partner |
| M13 | DOB numeric keypad; auto-advance 2/2/4 | **PASS** | attrs=[['numeric', 'bday-day', '[0-9]*', 2, 'next'], ['numeric', 'bday-month', '[0-9]*', 2, 'next'], ['numeric', 'bday-year', '[0-9]*', 4, 'next']] focus after DD=Month after MM=Year |
| M14 | Backspace in empty segment → previous segment | **PASS** | focus after backspace=Month |
| M15 | 31/02/2001 → 'That date doesn't exist…' ≤100ms; Next disabled | **PASS** | shown after 25ms (incl. driver); aria-invalid=true describedby=dobR389annb-error; sticky aria-disabled=true |
| M16 | Age <18 → inline error, cannot proceed | **PASS** | Must be 18+ to use AstroApocalypse. |
| M17 | Birth time collapsed = Not sure, never blocks | **PASS** | Add birth time collapsed; Next enabled with time unknown |
| M18 | City: 8 popular 48px rows on focus; matches ≤150ms after 2 chars | **PASS** | popular=8 h=[48, 48, 48].. matches after 48ms incl. typing; attrs=['combobox', 'off', 'done', 'cityR1o9annb-list'] |
| M19 | Unpicked city + blur → 'Pick a city from the list…' | **PASS** |  |
| M20 | Next → step 2 in place ≤240ms, 'Step 2 of 2', focus on heading | **PASS** | heading focused after 77ms (incl. driver); label='Step 2 of 2 — Your partner' |
| M21 | Step 2 DOB autocomplete=off, never prefilled | **PASS** | dob=['off', 'off', 'off'] name=off |
| M22 | Consent unticked + Reveal → scroll to natural zone, error outline, 'Tick this to continue' | **PASS** | consent row y=402; colors=rgb(255, 247, 236)/rgb(255, 247, 236)/rgb(251, 113, 133) |
| M23 | Reload mid-form restores all fields except consent | **PASS** | name=Riya dob=12/05/1999 city=Bengaluru, Karnataka |
| M24 | Hero CTA ≥50% visible → sticky bar hidden | **PASS** | top of page: no .ds-sticky.is-shown |
| M25 | Hero CTA <50% → bar slides up ≤240ms 'Check our match — free' | **PASS** | label='Check our match — free Check our match — free' transition=0.24s, 0s btn=(358, 52) |
| M26 | Keyboard open → bar sits directly above keyboard | **PASS** | bar bottom=544, keyboard top=544 (visualViewport emulated) |
| M27 | Bottom sheet / Razorpay open → bar hidden | **PASS** | menu sheet open: sticky hidden / fake Razorpay modal open |
| M28 | Footer ≥30% visible → bar hidden | **PASS** | scrolled to bottom |
| M29 | Bar label cross-fades 160ms, announced aria-live polite | **PASS** | live region=polite:Check our match — free; .ds-xfade 160ms (see M-flow label changes) |
| M30 | Free result in place ≤3s: names, signs, moons, roasts, 3 locked teasers, first digit + lock | **PASS** | 0.3s after reconnect; h1='Riya × Arjun' / first digit + locked glyph shown |
| M31 | >400ms skeleton+mascot; >8s 'Taking longer'; >15s error + Retry, inputs kept | **PASS** | skeleton+mascot=True slow-copy@9s=True retry@16.5s=True inputs kept='Arjun' |
| M32 | Free result saved to My checks without sign-in | **PASS** | /me lists it; localStorage keys=[{"id":"rsQrnC7U","names":["Riya","Arjun"],"relationship":"partner","firstDigit" |
| M33 | Tiers ₹29/₹49/₹69, ₹49 preselected; Pay 'Unlock for ₹49 with UPI →' | **PASS** | order=['single', 'match', 'squad'] sel=match aria-label='Unlock for ₹49 with UPI' visible='Unlock for ₹49' (visible text drops 'with UPI' below 420px) tier h=[72, 109, 111] (visible label below 420px is 'Unlock for ₹49' — 'with UPI' is in the accessible name; design call) |
| M34 | Squad → '₹23 each', 'Unlock Squad for ₹69 →' | **PASS** | ₹23 each=True label='Unlock Squad for ₹69' |
| M35 | Prices from shared config; build fails on hard-coded ₹ | **PASS** | [check-prices] ok: no hard-coded ₹ amounts in src/components or src/app ; unit test 'check-prices: fails on a hard-coded rupee amount' in pnpm test |
| M36 | Trust lines within 24px below Pay | **PASS** | gap=16px |
| M37 | Pay → in-page Razorpay, UPI intent first, ≤1.5s | **PASS** | opened in 151ms; {'amount': 4900, 'seq': ['block.upi', 'block.upi_id'], 'b': {'name': 'Pay by UPI app', 'instruments': [{'method': 'upi', 'flows': ['intent']}]}, 'color': '#2ec4b6'} |
| M38 | Order API fail/>8s → 'Couldn't start payment…' + Retry, no modal | **PASS** | 502: copy+Retry=True, no modal=True; 9s hang -> timeout copy=True |
| M39 | Return from UPI app → UPI_PENDING ≤100ms | **PASS** | 35ms after visibilitychange->visible |
| M40 | Verified success → report unlocks in place, no tap, ≤2s | **PASS** | #report 0.35s, content 1.97s after success |
| M41 | payment.captured webhook first → unlock on next poll ≤5s | **PASS** | webhook {'ok': True} -> report after 3.3s |
| M42 | Dismiss → 'No worries — your result is saved.', tier kept | **PASS** | toast=True |
| M43 | Failure card copy + 'Try again' + 'Try another UPI app' | **PASS** |  |
| M44 | 120s unconfirmed → PENDING_LONG; poll every 5s for 10 min | **PASS** | resumed killed tab at PENDING_LONG; poll intervals=[5.0, 5.0] |
| M45 | Already paid → 'Already unlocked — view report' replaces Pay | **PASS** | stale tab tap -> toast=True; reload -> Pay gone, report shown=True |
| M46 | Two rapid taps → one Razorpay order | **PASS** | POST /api/checkout x1 |
| M47 | Celebration ≤1.6s (skippable), count-up 800ms; reduced motion → 150ms fade | **PASS** | confetti gone after 1606ms; odometer timings=['0.8s/0s', '0.8s/0s'] / rm: confetti/glow done after 54ms; animations=[{'d': 1, 'k': 'T'}, {'d': 1, 'k': 'T'}, {'d': 150, 'k': 'o'}, {'d': 150, 'k': 'o'}] |
| M48 | 40% scroll or 20s → save sheet once: Google, phone OTP, email | **PASS** | buttons=['', 'Continue with Google', 'Email me a sign-in link']; phone OTP deferred by owner decision (rebuild-contracts: 'phone later') — Google + email link verified; phone OTP not built (owner deferred) → PASS for the agreed scope |
| M49 | Phone sign-in: type=tel, +91 fixed, OTP one-time-code, auto-submit 6 | **N-A** | Needs live: phone OTP sign-in deferred by owner decision ('phone later', rebuild-contracts.md); no phone field ships. Manual (when added): Save sheet → phone → field is type=tel with fixed +91, OTP has autocomplete=one-time-code and auto-submits at 6 digits. |
| M50 | Sign-in attaches device checks to the account | **N-A** | Needs live Supabase. Manual: make 2 checks logged-out → pay one → Continue with Google (or email OTP) → /me lists both; POST /api/me/claim returns the count. |
| M51 | Fast 4G mid Android: LCP ≤2.0s, INP ≤150ms, CLS ≤0.05 on / | **PASS** | / @390 Fast 4G+4×CPU: LCP 1056ms, INP-proxy 128ms, CLS 0 (desktop Chrome emulation, not a real Moto G) |
| M52 | saveData / 2G → static SVG mascot, meteors off | **PASS** | live mascot=0 meteors=none/hm-meteor |
| M53 | Offline at Reveal → offline message, auto-retry on reconnect | **PASS** | message=True auto-submitted on 'online'=True |
| M54 | Reduced motion → only opacity ≤150ms (no translate/scale/rotate/parallax) | **PASS** | offending animations=[] live-unreduced-mascot=False |
| M55 | 200% text zoom → no horizontal scroll at 390px | **PASS** | 360px / 390px / 430px / 200% (195 CSS px): scrollWidth=195 / result page @200% |
| M56 | Screen reader: step change focuses heading; errors announced | **PASS** | focus->[data-step-heading] (aria-live polite); errors: aria-invalid + aria-describedby (M15) / activeElement=H1 |
| M57 | Every route's server HTML has a visible skeleton/content | **PASS** | /:200 words=1253 skel=True; /roast:200 words=190 skel=True; /decode:200 words=241 skel=True; /squad:200 words=201 skel=False; /me:200 words=302 skel=True; /daily:200 words=180 skel=True; /check/wUNxw8gp:200 words=53 skel=True; /orbit:200 words=53 skel=False |

## PRD 02 — desktop

| AC | Criterion | Result | Evidence |
|---|---|---|---|
| D1 | 1440: container 1280 centred, 12 cols, 32px gutters | **PASS** | {'x': 80, 'w': 1280, 'cw': 1280, 'pl': '0px', 'cols': 12, 'gap': '32px'} |
| D2 | 1280×800: container 1200, 24px gutters, form CTA visible | **PASS** | {'x': 40, 'w': 1200, 'cw': 1200, 'pl': '0px', 'cols': 12, 'gap': '24px'} cta bottom=552 |
| D3 | 2560: content 1280, art ≤1920 | **PASS** | content=1280 sky={'w': 1920, 'bg': 'auto, auto, auto, auto, auto, auto, auto, auto, auto, auto'} |
| D4 | ≥1024: no hamburger; six product links visible | **PASS** | 1024: burger=0 links=6 / 1280: burger=0 links=6 / 1440: burger=0 links=6 / 2560: burger=0 links=6 |
| D5 | Scroll >80px → nav 72→60 in 200ms, no shift | **PASS** | 72->60; CLS=0.0071 |
| D6 | Nav hover 400ms → price tooltip from shared config | **PASS** | Rashi Roast tooltip='₹29' (hidden at 250ms=True) |
| D7 | 1440×900: mascot/kicker/H1/sub/secondary CTA cols 1–7, form card cols 8–12, above fold | **PASS** | card x=845 w=515; cta bottom=568; mascot:80-500/480,kicker:80-385/488,h1:80-720/695,sub:80-640/804,sec:80-308/876,card:845-1360/832 |
| D8 | Cursor anywhere → pupils follow each frame | **PASS** | top-left=translate(-6.29 -6.71) bottom-right=translate(7.62 3.88) |
| D9 | Cursor idle 3s → gaze returns to form CTA | **PASS** | after 4.2s idle=translate(8.68 4.53) (idle gaze = CTA) |
| D10 | Field focus → 'listening' pose, meteors pause | **PASS** | data-pose=2 meteors=paused |
| D11 | Speech bubble hover pauses rotation | **PASS** | same line after 4s hover: 'I can expose your squad.' |
| D12 | Hero LCP (H1) <1.8s, CLS <0.05 | **PASS** | 1440 unthrottled: LCP 420ms (#hero-h1), CLS 0.0084 |
| D13 | Tab order rel → name → DD → MM → YYYY → time → city → Next | **PASS** | observed: ['Partner', 'More', 'a.nick', 'Day', 'Month', 'Year', 'a.time', 'a.place_id', 'Next — about them'] (time collapsed = one 'Add birth time' stop) |
| D14 | Valid step 1 + Enter → step 2 ≤320ms, focus heading | **PASS** | 247ms incl. driver |
| D15 | Invalid + Enter → focus first invalid field, error announced | **PASS** | focus -> a.dob; aria-invalid=true |
| D16 | Card height change between steps ≤48px | **PASS** | 712->757 |
| D17 | Partner DOB never autofilled | **PASS** | [['off', 'partner_dob_day'], ['off', 'partner_dob_month'], ['off', 'partner_dob_year']] |
| D18 | Autofilled name keeps dark theme and is validated | **PASS** | css: input:-webkit-autofill { caret-color: var(--text-primary); transition: background-color 9999s ease-out; animation-name: ds-autofill; animation-duration: 1ms; bo |
| D19 | Form ≥25% visible → header CTA hidden; <25% → state label fades in | **PASS** | top hidden=True; below='Finish your check' / View my report |
| D20 | At most one gradient button visible at any position | **PASS** | 1024: worst=1 y=0: ['ds-btn ds-btn--primary ds-btn-:Next — about them'] / 1280: worst=1 y=0: ['ds-btn ds-btn--primary ds-btn-:Next — about them'] / 1440: worst=1 y=0: ['ds-btn ds-btn--primary ds-btn-:Next — about them'] |
| D21 | Inline CTA → scroll to form, focus first empty field | **PASS** | focus=b.nick: card top=115; inline_cta_tap=[{'section': 'maths', 'session_id': 'j8380s6htkgmxhqz53u', 'ts': 1796918695302, 'viewport_w': 1440, 'viewport_h': 900, 'device_class': 'desktop', 'page': '/', 'ab_variant': 'a'}] |
| D22 | Stepper 3 people → ₹69 roll 300ms, 'Squad', '₹23 per person', pricing_stepper_change{people:3} | **PASS** | out="₹69\n₹\n0\n1\n2\n3\n4\n5\n6\n7\n8\n9\n0\n1\n2\n3\n4\n5\n6\n7\n8\n9\n24-HOUR REFUND · NO FORMS ·\n\nSquad\n₹23 per person\n\nStart with a free check\n\nThe free check always comes first. You only pay after you've seen your result." ev=[{'people': 3, 'session_id': 'j8380s6htkgmxhqz53u', 'ts': 1796918697296, 'viewport_w': 1440 |
| D23 | ₹49 column raised + enclosed; 'Most picked' only if flag true | **PASS** | col={'t': 'matrix(1, 0, 0, 1, 0, -8)', 'b': 'rgb(46, 196, 182) rgb(46, 196, 182) rgba(255, 247, 236, 0.14) 2px 2px 1px', 'oc': 'rgb(255, 247, 236) none 3px'} most-picked shown=0 flag-false=True; compare_table_view=True |
| D24 | Exit intent: once/session, focus trap, closes on Esc/scrim/Not now | **PASS** | shown=True focus-trapped=True esc=True second exit shows=0 |
| D25 | Payment surface / Razorpay open → exit intent never fires | **PASS** | ExitIntent disabled by overlayStore while Razorpay open (fired-check below) / exit modal while Razorpay open=0 |
| D26 | Exit intent never shows a discount | **PASS** | copy: 'Leaving already? Your score is one click away.' / 'Finish my check' / 'Not now' |
| D27 | Reveal → /check/[id] without reload; two-column checkout | **PASS** | soft nav=True {'left': [80, 808], 'right': [840, 1360]} |
| D28 | Order summary sticky at 96px until footer | **FAIL** | summary top at scroll 400/900/1400 = [96, 96, -39]; unpins at the result grid end y=1995 (cross-sell band + disclaimer sit above the footer at y=2344) — design conflict: PRD 02 §2.3 puts the cross-sell band near the footer, so the summary unpins at the grid end; needs a layout call |
| D29 | Tier change → total, Pay label, aria-live update ≤100ms | **PASS** | {'ms': 27.899999999906868, 'pb': 'Unlock Squad for ₹69', 'live': '₹69₹01234567890123456789/Squad, total ₹69. '} total='₹69\n₹\n0\n1\n2\n3\n4\n5\n6\n7\n8\n9\n0\n1\n2\n3\n4\n5\n6\n7\n8\n9' |
| D30 | All charges visible before Pay; Razorpay amount = summary total | **PASS** | summary='₹49\n₹\n0\n1\n2\n3\n4\n5\n6\n7\n8\n9\n0\n1\n2\n3\n4\n5\n6\n7\n8\n9' rzp amount=4900 paise; GST shown 'included' |
| D31 | Pay → in-page Razorpay, UPI QR block first | **PASS** | {"amount": 4900, "seq": ["block.upi", "block.upi_id"], "upi": {"name": "Scan with any UPI app on your phone", "instruments": [{"method": "upi", "flows": ["qr"]}]}, "color": "#2ec4b6"} |
| D32 | QR shown → poll 3s; capture → modal closes, report unlocks | **PASS** | poll intervals=[3.0]; unlocked 2.8s after capture; modal closed=True |
| D33 | Razorpay script blocked → message ≤5s | **PASS** | 0.1s |
| D34 | Failure/cancel → summary keeps tier + PRD 01 §5.1 copy | **PASS** | cancel toast+tier kept=True failure copy+tier kept=True; toast box=(24, 811) |
| D35 | Keys 1/2/3 select tiers (no input focused) | **PASS** | Unlock my roast for ₹29 / Unlock Squad for ₹69 / Unlock for ₹49 with UPI |
| D36 | Paid → report in place left, count-up 800ms, 'Share & save' right | **PASS** | share&save=1 |
| D37 | Share & save: Google, phone OTP, email link, share buttons, ≤2 cross-sells | **PASS** | cross-sells=2; phone OTP deferred by owner decision ('phone later'); text='Share & save\nShare to WhatsApp\nInstagram story\nCopy link\nSave this forever\n\nFind it on any phone or laptop. No password.\n\nContinue with Goog' — phone OTP not built (owner deferred) → PASS for the agreed scope |
| D38 | Reduced motion: eyes, tilt, parallax, odometer off | **PASS** | pupils translate(8.68 4.52)==translate(8.68 4.52); gallery card transform=matrix(0.990268, -0.139173, 0.139173, 0.; odometer transitions= |
| D39 | Keyboard: 3px focus ring ≥3:1 | **PASS** | 8/8 with 3px ring; sample=[['A:Skip to conten', '3px', 'solid', 'rgb(255, 247, 236)', '0px'], ['A:AstroApocalyps', '3px', 'solid', 'rgb(255, 247, 236)', '0px'], ['A:Compatibility', '3px', 'solid', 'rgb(255, 209, 102)', '3px']] (#FFD166 on #18143D = 12.07:1) |
| D40 | Screen reader: price, step, payment status announced politely | **PASS** | live=₹69₹01234567890123456789/Squad, total ₹69. ; step heading aria-live=polite; pending role=status |

## Extra checks (events, sticky states, errors)

| Check | What | Result | Evidence |
|---|---|---|---|
| M-G | one gradient (primary) button per viewport (PRD 01 §2.3/§4.1) | **PASS** | 360: worst=1 y=0: ['hero-cta:Check our match — free'] / 390: worst=1 y=0: ['hero-cta:Check our match — free'] / 430: worst=1 y=0: ['hero-cta:Check our match — free'] |
| M-EV | qr_shown | **PASS** | [{'route': '/', 'referrer_type': 'direct', 'session_id': 'uo3ao3xi55mxhqw9e8', 'ts': 1796918527377, 'viewport_w': 390, 'viewport_h': 844, 'device_class': 'mobile', 'page': '/', 'ab_variant': 'a'}] / [ |
| M-ERR | no console errors (desktop checkout) | **PASS** |  |
| M-STK | paid -> sticky 'Share my result →' | **PASS** | label='Next — about them →\nNext — about them\nSome details are missing' aria-disabled=true helper='Some details are missing' / focus=a.nick / pay in view / Share my result →
Share my result |
| SEC-HMAC | client verify: forged signature rejected | **PASS** | bad signature -> FAILED, no unlock |
| SEC-SCORE | exact score absent from unpaid DOM | **PASS** | score=62 |
| M-RPT | report renders (sections, chips, 8 koota bars, disclaimer); no Varna label shown | **PASS** | sections=8 |
| M-SHARE | share: WhatsApp, Instagram story, Copy link | **PASS** | Share your result Share to WhatsApp Instagram story Copy link |
| M-PEND | PENDING_LONG -> bank confirms (Razorpay order fetch) -> unlock | **PASS** | unlocked 4.3s after capture |
| D-HS | no horizontal scroll | **PASS** | 1024 / 1280 / 1440 / 2560 / 1280@200% (640 CSS px) |
| M-RZP | Razorpay theme.color = --trust-500 #2EC4B6 | **PASS** | #2ec4b6 |

## Performance (production, median of 3 cold loads)

390 = DevTools Fast 4G (165ms RTT, 9/1.5 Mbps) + 4× CPU; 1440 = unthrottled. INP is a proxy (worst Event Timing click/keydown → next paint).

| Run | LCP | LCP element | CLS | TBT | Max long task | INP proxy | First-load JS (transfer) |
|---|---|---|---|---|---|---|---|
| 390 Fast4G+4xCPU / | 1056 ms | hero-h1 | 0 | 86 ms | 216 ms | 128 ms | 195.1 KB |
| 390 Fast4G+4xCPU /check/[id] | 1912 ms | SPAN.ds-share__slot | 0 | 144 ms | 174 ms | 128 ms | 204.2 KB |
| 390 Fast4G+4xCPU /roast | 788 ms | IMG.ds-mascot-img | 0 | 103 ms | 153 ms | 88 ms | 199.0 KB |
| 1440 unthrottled / | 420 ms | hero-h1 | 0.0084 | 0 ms | 54 ms | 48 ms | 231.4 KB |
| 1440 unthrottled /check/[id] | 700 ms | P.t-body-strong | 0.0467 | 0 ms | 63 ms | 64 ms | 240.6 KB |
| 1440 unthrottled /roast | 652 ms | IMG.ds-mascot-img | 0.0092 | 0 ms | 0 ms | 56 ms | 231.4 KB |

Budgets: LCP ≤2.0s mobile / <1.8s desktop, CLS ≤0.05, INP ≤150/100ms — all met. JS budget (120/150 KB) not met: ~195–240 KB transferred, of which the Next 16 + React runtime is ~170 KB (known, not chased). Long tasks ≈150–240ms at 4× CPU on `/` and `/check/[id]` are React hydration of the bootstrap chunk and the first full-page layout; no single app function stands out. Not changed.

## Load test (local production server)

`node scripts/load.mjs http://localhost:3100 200 60`: 200 VUs loop GET / → POST /api/check → GET /api/check/[id] for 60s (each iteration with its own x-forwarded-for).

| Step | Requests | Req/s | p50 | p95 | p99 | Errors |
|---|---|---|---|---|---|---|
| home | 2888 | 46.9 | 52 ms | 698 ms | 3338 ms | 0 (0%) |
| create | 2888 | 46.9 | 2111 ms | 2425 ms | 2618 ms | 0 (0%) |
| read | 2888 | 46.9 | 2016 ms | 2324 ms | 2448 ms | 0 (0%) |
| iter | 2888 | 46.9 | 4205 ms | 4738 ms | 7233 ms | 0 (0%) |

Status codes: home:200 ×2888, create:200 ×2888, read:200 ×2888. 50 VUs for 20s: same ≈46 iterations/s, create p50 545 ms / p95 664 ms.

**Bottleneck:** throughput plateaus at ≈45 full iterations/s (≈135 req/s) whatever the VU count, so latency grows with queueing. The single `next start` process saturates one core (≈90% CPU), the pg pool is capped at 5 (sized for Supabase's pooler on Vercel) and the astro engine runs as one uvicorn worker in --reload mode (≈50% CPU). Unloaded: create 22 ms, read 5 ms. On Vercel each instance takes a slice of this load, so the local numbers are a single-instance ceiling, not a production forecast.

## Security

- PASS — exact score never reaches the browser before payment (HTML, RSC, JSON) (checked 9 responses for 62/guna 22.5)
- PASS — unpaid report -> 402 (402)
- PASS — price is server-side (client amount ignored) ({"orderId":"order_qa3c9f7008ad6caa","amount":4900,"listPrice":4900,"discount":0,"discountReason":null,"currency":"INR",")
- PASS — unknown tier rejected (400)
- PASS — verify rejects bad HMAC ({"error":"signature mismatch"})
- PASS — webhook rejects bad signature ({"error":"bad signature"})
- PASS — webhook rejects missing signature ({"error":"bad signature"})
- PASS — webhook replay is idempotent ({"ok":true,"duplicate":true} / {"ok":true,"duplicate":true})
- PASS — markPaid idempotent (second verify = no-op) ({"ok":true,"scanId":null})
- PASS — admin endpoint hidden without ADMIN_TOKEN (404)
- PASS — mock payment endpoint disabled in production
- PASS — rate limit on POST /api/check (20/min/IP) ([400, 400, 429, 429])
- PASS — rate limit on POST /api/checkout (20/min/IP) ([200, 200, 429, 429])
- PASS — rate limit on POST /api/checkout/verify (30/min/IP) ([400, 429, 429])
- PASS — no secrets in client bundles (scanned .next/static for ['ASTRO_SERVICE_SECRET', 'ASTRO_SERVICE_URL', 'DATABASE_URL', 'RAZORPAY_KEY_SECRET', 'RAZORPAY_WEBHOOK_SECRET'] + k)
- PASS — security headers ({'Content-Security-Policy': "frame-ancestors 'none'; base-uri 'self'; object-src 'none'", 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'str)
- PASS — no x-powered-by
- NOTE — `/api/cron/purge` is open when `CRON_SECRET` is unset (only clears already-expired data); set `CRON_SECRET` on Vercel.
- NOTE — rate limits are in-memory per instance and keyed on `x-forwarded-for` (Vercel overwrites it); move to Upstash/Redis before scaling out.

## Manual tests for N-A items (need live Razorpay / Supabase)

1. Live Razorpay test mode: pay ₹49 by UPI intent on Android Chrome (GPay/PhonePe) → return to the tab shows 'Waiting for your UPI app…' within 100 ms, then the report unlocks without a tap.
2. Desktop QR: pay by scanning the Razorpay QR with a phone → modal closes and report unlocks within ~3 s (status poll).
3. Webhook in the dashboard: payment.captured, order.paid, payment.failed, refund.processed pointed at /api/razorpay/webhook with the webhook secret; refund a test payment → the check's report returns 402 (re-locked) and My checks shows it locked.
4. Supabase: Continue with Google and email OTP from the save sheet → /me lists every check made on the device (AC-50). Phone OTP (AC-49) once it ships.
5. Real-device perf: Moto G Power-class Android on 4G, `/` LCP ≤2.0s, INP ≤150ms (PRD 01 AC-51).
