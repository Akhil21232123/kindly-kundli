# 06 · Motion tech: "crazy cool animations" that still run on a ₹10k Android

Researcher R6 · 14 Dec 2026

**How to read this.** Three kinds of evidence are used, and each claim says which one it rests on:

- **[measured]** I installed the package today and bundled it with esbuild (minified, gzip -9, React external). These are real numbers for the exact versions listed, not vendor claims.
- **[source]** A page I fetched today, linked inline.
- **[background]** My own prior knowledge, not re-verified in this session. Treat as a lead to check, not a fact.

**Limit on this research.** The web-search budget for this run is shared across all researchers and ran out after 8 of my searches. The rest of the evidence comes from fetching primary pages directly (caniuse, MDN, Chrome docs, StatCounter, IDC, Counterpoint, vendor docs) and from local measurement. Gaps this left are listed in section 7.

---

## 1. What the codebase has today

Findings from `apps/web` (Next.js 16.5.1, React 19.3.1, Tailwind 4.3.3):

| Thing | Where | State |
|---|---|---|
| Animation libraries | `package.json` | None. All motion is CSS keyframes (36 `@keyframes` across 4 CSS files) plus hand-written `requestAnimationFrame`. |
| Score reveal | `src/components/ux/ScoreReveal.tsx` | Count-up over 1.4 s, then 70 DOM `<span>` confetti pieces portalled to `<body>`. |
| "Reading your stars" overlay | `src/components/ux/StarReveal.tsx` | CSS star field, two CSS meteors, a list of real chart facts appearing every 430 ms. Skippable. Honours reduced motion. |
| Scroll effects | `src/components/home/ScrollFx.tsx` | Three IntersectionObservers that add classes. No scroll-scrubbing. |
| Canvas | `src/components/orbit/render.ts` (475 lines) | 2D canvas game renderer with a 500-particle cap and DPR capped at 2. Proof the team can already ship canvas work. |
| Mascot | `src/components/ds/mascot/` + `public/mascot/*.svg` (124 KB, 9 poses) | Hand-animated SVG (`MascotLive.tsx`, 243 lines). No Rive or Lottie. |
| Haptics | `src/components/ds/Button.tsx:41`, `orbit/OrbitGame.tsx:145` | `navigator.vibrate?.(8)` in two places. No shared vocabulary. |
| Sound | none | No `AudioContext` anywhere. |
| Share images | `src/app/api/card/[id]/route.tsx` and 3 more routes | Server PNG via `next/og` `ImageResponse`, 1080×1920 or 1080×1080, shared with `navigator.share({ files })` in `ShareCardButton.tsx`. |
| Share video | none | Nothing. |
| Device tiering | none | Only `prefers-reduced-motion` checks and one DPR cap. No `deviceMemory`, `saveData` or frame-rate governor. |
| JS weight | `.next/static/chunks` | All client chunks together are 177 KB gzip [measured from the existing build]. |

Two things the redesign must respect:

- **Score sealing.** The server sends only the first digit before payment (`hookView` in `src/lib/scan.ts`; `r.score.firstDigit` in the client). Any reveal effect, scratch card or shader must be drawn from what the server sent. The real score must never sit hidden under a canvas in the browser before payment.
- **All astrology maths lives in `services/astro`.** A "real sky" must be drawn from planet longitudes the engine returns. Do not add a client-side ephemeris library.

Note: two versions of rule 2 in `CLAUDE.md` were in play during this session (one says no digit at all, one says first digit only). The code implements first digit only. The recipes below work under either rule.

**So for AstroApocalypse:** the app has room. Adding a 60 KB lazy motion bundle to the result route raises total JS by about a third, and none of it needs to touch the landing page's critical path.

---

## 2. State of the art, 2025–2026

### 2.1 Who is winning and with what

Awwwards Sites of the Month in 2026 went to Obys (Nov), Active Theory (Oct), The First The Last (Aug, Jun), Lusion (Apr), Immersive Garden (Mar), Shopify Design (Feb) and Bruno Simon (Jan) ([Awwwards SOTM list](https://www.awwwards.com/websites/sites_of_the_month/)). The page does not list technologies per site, so I could not verify stacks today. [background] Lusion, Active Theory, Immersive Garden and Bruno Simon are WebGL-first studios; the common recipe across this tier is a custom WebGL scene, GSAP timelines, Lenis scroll and split-text typography. Codrops' newest tutorial (3 Dec 2026) is a procedural texture shader in Three.js with TSL ([Codrops](https://tympanus.net/codrops/)), which matches that picture.

These sites are judged on desktop, on fast machines. None of them is a model for a ₹10k phone. What transfers is the vocabulary (shader reveals, split text, scrubbed scroll, tactile drag), not the weight.

**So for AstroApocalypse:** borrow three ideas from the award tier (one shader moment, split-text typography, one draggable object) and build each at a tenth of the weight. Do not copy the always-on WebGL background.

### 2.2 Library by library

Sizes are **[measured]** gzip for the import shown, on today's versions.

| Tool | Version | Gzip | Licence | Verdict for this product |
|---|---|---|---|---|
| CSS scroll-driven animations | platform | 0 | — | **Use.** Chrome/Edge 115 (Jul 2023), Safari 26, Firefox 159 (27 Oct 2026); now Baseline newly available ([InfoQ](https://infoq.com/news/2026/12/firefox-159-scroll-animations), [caniuse](https://caniuse.com/mdn-css_properties_animation-timeline_scroll)). Samsung Internet 23+. UC Browser no. |
| View Transitions (same-document) | platform | 0 | — | **Use.** Chrome 111, Safari 18, Firefox 144; Baseline since 14 Oct 2025 ([web.dev](https://web.dev/blog/same-document-view-transitions-are-now-baseline-newly-available), [Chrome blog](https://developer.chrome.com/blog/view-transitions-in-2025)). React 19.3 ships `<ViewTransition>` and Next 16 App Router needs no config (local Next docs, `app/guides/view-transitions.md`). |
| View Transitions (cross-document) | platform | 0 | — | Not needed (App Router navigations are same-document). Chrome 126+, Safari 18.2+, Samsung Internet no ([caniuse](https://caniuse.com/cross-document-view-transitions)). |
| GSAP core | 3.15.1 | 27.7 KB | GSAP standard "no charge" | **Use, lazy.** Free including all former Club plugins since 30 Apr 2025; commercial use allowed. The one prohibition is building a visual no-code animation tool that competes with Webflow ([licence](https://gsap.com/community/standard-license/), [Webflow](https://webflow.com/blog/gsap-becomes-free)). Not MIT: it is a custom licence, fine for this product. |
| + ScrollTrigger | | +17.6 KB | | Skip. CSS scroll timelines cover the need. |
| + SplitText | | +3.2 KB | | Use. |
| + ScrambleTextPlugin | | +3.5 KB | | Optional; a hand-written scramble is ~0.6 KB. |
| + Draggable + InertiaPlugin | | +15.5 KB | | Use only if the fling stack ships. |
| + Flip | | +8.8 KB | | Skip; View Transitions do this. |
| Motion (was Framer Motion), `motion.div` | 15.0.2 | 55.9 KB | MIT | Skip as the main engine. |
| Motion, `m` + `LazyMotion` + `domAnimation` | | 37.2 KB | | Vendor says ~5 KB initial + 24 KB lazy ([Motion docs](https://motion.dev/docs/react-reduce-bundle-size)); my single-bundle total is 37 KB. Drag and layout need `domMax` (54.5 KB). |
| Motion, `animate` from `motion/mini` | | 3.3 KB | | Good tiny WAAPI helper if GSAP is not loaded on a page. |
| Lenis | 1.3.30 | 6.3 KB | MIT | **Skip on mobile.** It smooths wheel input by default; touch scrolling stays native unless `syncTouch` is on, and that has known quirks ([Lenis README](https://github.com/darkroomengineering/lenis)). Phones are over 90% of this audience. |
| three.js, minimal points scene | 0.187.0 | 132 KB | MIT | Skip. Even a seven-class import does not tree-shake below 132 KB. |
| three + react-three-fiber | 9.8.2 | 250 KB | MIT | Skip. |
| OGL, minimal (Renderer, Program, Mesh, Geometry, Camera) | 1.0.11 | 13.4 KB | Unlicense | **Use, lazy.** Last npm publish Jan 2025: stable, slow-moving. |
| Rive `@rive-app/canvas-lite` | 2.59.0 | 66.9 KB JS + 380 KB wasm | MIT | Skip for now. Rive claims files 10–15× smaller than Lottie JSON ([Rive](https://rive.app/blog/rive-as-a-lottie-alternative), vendor claim), but the runtime costs ~447 KB before the first frame. Lite build drops text, layouts, scripting and audio ([Rive docs](https://rive.app/docs/runtimes/web/web-js)). |
| dotLottie web | 0.83.2 | 12.9 KB JS + 492 KB wasm | MIT | Skip. |
| lottie-web (light) | 5.13.0 | 48.8 KB | MIT | Skip. Last publish May 2025. |
| Theatre.js core | 0.7.2 | 35.2 KB | Apache-2.0 | Skip. Last npm release May 2024; the README says development moved to a private repo ([GitHub](https://github.com/theatre-js/theatre)). |
| Spline runtime | 2.0.248 | **1,232 KB** | proprietary | Skip. Over a megabyte gzip before any scene file. |
| canvas-confetti | 1.9.4 | 4.3 KB | ISC | Optional. A custom star burst on the existing canvas code is about the same effort. |
| matter-js | 0.20.0 | 27.5 KB | MIT | Skip; a card fling needs a spring, not a physics engine. |
| zzfx | 1.4.0 | 1.0 KB | MIT | **Use** for synthesised UI sounds (no audio files). |
| howler | 2.2.4 | 10.2 KB | MIT | Skip. |
| mediabunny (MP4 + canvas source) | 1.66.7 | 55.5 KB | MPL-2.0 | **Use, lazy, on tap of "Make reel" only.** Successor to mp4-muxer/webm-muxer, wraps WebCodecs ([Mediabunny](https://mediabunny.dev/guide/introduction)). |
| detect-gpu | 5.0.70 | 3.3 KB | MIT | Skip. Fetches benchmark JSON from a CDN at runtime, and its data source stopped updating in Dec 2025 ([GitHub](https://github.com/pmndrs/detect-gpu)). |
| astronomy-engine | 2.1.19 | 21.5 KB | MIT | Skip; the FastAPI engine already has Swiss Ephemeris. |

**So for AstroApocalypse:** the stack is the platform first (CSS scroll timelines, View Transitions, canvas 2D), then GSAP core + SplitText for choreography, OGL for exactly two WebGL moments, and no character runtime. The existing SVG mascot stays.

---

## 3. Performance reality in India

### 3.1 Devices

- **Chrome dominates.** Chrome for Android has 88.4% of mobile browsing in India; Safari iPhone 2.9%, Opera ~2.2%, UC Browser 0.7% (StatCounter, Nov 2026, [mobile browser versions](https://gs.statcounter.com/browser-version-market-share/mobile/india)). On Android alone, the versions StatCounter can identify are Chrome 156–158 ([Android, India](https://gs.statcounter.com/browser-version-market-share/android/india)). Chrome on Android updates itself, so most users have the last two or three releases.
- **Android versions are newer than expected.** Android 16: 38.0%, 15: 19.1%, 14: 9.3%, 13: 9.5%, 12: 6.6%, 11: 6.1% ([StatCounter](https://gs.statcounter.com/android-version-market-share/mobile/india), Nov 2026). About 11% is unlisted and presumably older. That tail is where an old, frozen Chrome may live (my inference; StatCounter does not break it down).
- **New phones are getting dearer, old phones are staying in use.** Q3 2026 shipments fell 23.3% to 36.8M and the average selling price hit a record US$371. Sub-$100 phones collapsed from 16.2% to 1.9% of shipments; the $100–200 band is still the biggest at 40.6% ([IDC](https://www.idc.com/resource-center/press-releases/india-smartphone-shipments-q3-2026/)). Counterpoint puts the sub-₹20,000 drop at 47% and blames record memory prices ([Counterpoint](https://www.counterpointresearch.com/en/insights/india-smartphone-market-slumps-20-yoy-in-q3-sub-inr-20000-shipments-nearly-halve)). Fewer cheap new phones means the installed base ages: a 16–26 audience is often on a two-to-four-year-old budget phone or a hand-me-down (my inference from the shipment data).
- **Chipsets.** MediaTek had 45% of Q3 2026 shipments ([Counterpoint](https://www.counterpointresearch.com/en/insights/india-smartphone-market-slumps-20-yoy-in-q3-sub-inr-20000-shipments-nearly-halve)). [background] The ₹8–12k class is mostly MediaTek Helio G-series and Dimensity 6000-series or Unisoc T-series, with ARM Mali or PowerVR GPUs, 4–6 GB RAM and 720p-class 90 Hz screens.
- **Evidence is thin on RAM mix.** No source fetched today gives India's installed-base RAM distribution. Plan for 4 GB as the design floor and measure real users (section 6).
- **WebGPU is not a safe target.** Chrome has it on Android from version 121, but only on Android 12+ with Qualcomm or ARM GPUs ([Chrome docs](https://developer.chrome.com/docs/web-platform/webgpu/overview)). Roughly one in four Indian Android users is on Android 11 or older or unlisted. Use WebGL2.

**So for AstroApocalypse:** target Chrome on Android, last three versions, WebGL2, 4 GB RAM, a Mali-class GPU and a 720×1600 screen. Everything in the table of platform features in 2.2 works for about 88% of sessions; UC, Opera Mini and old WebViews get the static tier.

### 3.2 Budgets

- Alex Russell's 2026 baseline essay could not be fetched (robots block). A third-party summary reports median mobile pages at 2.6 MiB with JavaScript at 680 KiB (P50) and 1.3 MiB (P75), and fewer than half of mobile origins passing Core Web Vitals ([summary](https://engineered.at/articles/the-performance-inequality-gap-2026)). Treat those figures as second-hand.
- Interaction to Next Paint is good at 200 ms or less at the 75th percentile; poor above 500 ms ([web.dev](https://web.dev/articles/inp)).

Recommended budgets for this product (my targets, not from a source):

| Budget | Target |
|---|---|
| Landing route, JS on the critical path for motion | 0 KB (CSS only) |
| Result route, lazy motion chunk | ≤ 50 KB gzip (GSAP core + SplitText + OGL + own code ≈ 48 KB) |
| On-demand extras (fling stack, reel export) | each ≤ 60 KB gzip, loaded on tap |
| Total client JS for any route | ≤ 230 KB gzip (today: 177 KB for everything) |
| Frame cost while animating | ≤ 8 ms script per frame on the floor device; no task over 50 ms |
| Shader resolution | render at 0.5–0.75× device pixels on the lite tier |
| Animated properties | `transform`, `opacity`, `clip-path` only; never `filter: blur()` or `backdrop-filter` on moving elements |
| INP | ≤ 200 ms at P75, measured in the field |

**So for AstroApocalypse:** add a `web-vitals`-style INP and dropped-frame beacon to the existing `src/lib/analytics.ts` events before shipping motion, so the tiers are tuned from real Indian sessions rather than guesses.

### 3.3 Degrading gracefully: the signals available

| Signal | Support | Use |
|---|---|---|
| `prefers-reduced-motion` | all | Hard switch to the static tier. Already checked in several components. |
| `navigator.connection.saveData` | Chromium only, limited availability ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/NetworkInformation/saveData)) | Static tier; never auto-load WebGL or video code. |
| `navigator.deviceMemory` | Chromium only; rounded to a power of two and clamped; MDN advises not to depend on it alone ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/deviceMemory)) | ≤ 2 → static. 4 → lite. ≥ 8 → full. |
| `navigator.hardwareConcurrency` | all | Weak; nearly every phone says 8. Only use ≤ 4 → lite. |
| `navigator.getBattery()` | Chromium only, limited availability ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Battery_Status_API)) | Below 15% and not charging → drop one tier. |
| WebGL2 context + `failIfMajorPerformanceCaveat` | all | No context → static. |
| **Measured frame time** | all | The only signal that is true. Time the first 20 frames of any canvas effect; over 24 ms average → halve resolution; still over → swap to the CSS fallback mid-flight. |

**So for AstroApocalypse:** write one ~40-line `useMotionTier()` hook in `src/components/ds/hooks.ts` returning `"static" | "lite" | "full"`, plus a frame-time governor inside each canvas effect. No library.

---

## 4. Effect recipes

KB figures are gzip. "Own code" estimates are mine.

### 4.1 Scratch-card reveal
- **What:** a foil layer over the result card; the user rubs it off with a finger. [background] Google Pay's scratch-card rewards made this gesture familiar in India; I could not source usage data today.
- **How:** one 2D canvas above the content. Paint foil (gradient + noise), then on `pointermove` draw circles with `globalCompositeOperation = "destination-out"`. Sample every 8th pixel of a 32×32 downscaled copy every 150 ms; at 55% cleared, fade the canvas out. Fire `navigator.vibrate(6)` at most every 60 ms while scratching.
- **Cost:** ~1.5 KB own code. 2D canvas compositing is cheap on any phone. Set `touch-action: none` on the canvas only.
- **Fallback:** a "Tap to reveal" button that cross-fades (also the keyboard and screen-reader path).
- **Rules:** before payment the layer hides only what the server sent (first digit and "?"). After payment it hides the real score. The outcome is fixed before the scratch, so say so nowhere that it is a "chance" or a "win"; it is a reveal, not a lottery.

### 4.2 Shader "cosmic reveal" for the paid score
- **What:** on unlock, a full-card nebula collapses into the score digits, then clears.
- **How:** OGL full-screen triangle, one fragment shader: two octaves of value noise, a radial "collapse" uniform driven by a GSAP timeline (1.6 s), and the score rendered as DOM text above the canvas (text stays crisp, selectable and accessible). Destroy the GL context when done.
- **Cost:** OGL 13.4 KB + ~2 KB shader. On the lite tier render at 0.5× resolution and one noise octave.
- **Fallback:** the current count-up in `ScoreReveal.tsx` with a CSS radial `clip-path` wipe.

### 4.3 Real sky from the two charts
- **What:** a star field with the nine grahas placed at their actual sidereal longitudes for each person's birth moment; the two skies rotate into alignment as the match is computed. Every dot is a computed fact, which is the product's whole promise.
- **How:** the engine already returns longitudes. Map longitude to angle on a tilted ring; draw ~600 background stars and 18 planet sprites as GL points in one draw call (OGL `Geometry` + point-sprite shader). Twinkle in the vertex shader from a per-star seed. Tilt with `deviceorientation` only on the full tier, and only after a tap.
- **Cost:** shares OGL; +3 KB own code. One draw call; fine at 60 fps on Mali-class GPUs at 0.75× resolution (my expectation, to be measured).
- **Fallback (lite):** the same layout on a 2D canvas with 150 stars, no twinkle. **Static:** an inline SVG ring with the planet glyphs.

### 4.4 Text decode / scramble
- **What:** roast lines and koota values resolve from random Devanagari and Latin glyphs into the final text.
- **How:** own ~0.6 KB function: for each character, show a random glyph until its reveal time, update at 30 fps, write `textContent` once per frame. Keep the real string in `aria-label` and set `aria-hidden` on the animated node. Use `font-variant-numeric: tabular-nums` and a fixed-width container to avoid layout shift. GSAP ScrambleTextPlugin (+3.5 KB) does the same if GSAP is already loaded.
- **Cost:** negligible; one text node per line.
- **Fallback:** plain text.

### 4.5 Kinetic typography for the verdict
- **What:** the one-line verdict slams in word by word, scaled and rotated, with one accent word that overshoots.
- **How:** GSAP SplitText by words (not characters; Devanagari conjuncts and emoji break under naive character splitting), then a staggered timeline on `transform` and `opacity`. Set `will-change: transform` only during the animation.
- **Cost:** GSAP core + SplitText 30.8 KB. Under 20 animated nodes.
- **Fallback:** server-rendered word `<span>`s with a CSS `animation-delay` stagger (0 KB).

### 4.6 Fling card stack
- **What:** the roast as a deck of cards you throw off the screen; each throw reveals the next.
- **How (light):** pointer events + a ~2 KB own spring: track velocity over the last 80 ms, on release either spring back or project out along the velocity vector with rotation. Only the top two cards are in the DOM as composited layers.
- **How (rich):** GSAP Draggable + InertiaPlugin (+15.5 KB).
- **Cost:** two layers moving on the compositor; cheap. Haptic tick on release.
- **Fallback:** the existing tap-through `StoryMode.tsx` (it already exists in two places: `components/ux` and `components/check`).

### 4.7 Scroll-scrubbed storytelling
- **What:** the eight kootas fill in one by one as the report scrolls; a progress constellation draws along the side.
- **How:** CSS only. `animation-timeline: view()` on each koota row with `animation-range: entry 10% cover 40%`; `scroll()` on the root for the side constellation's `stroke-dashoffset`. Wrap in `@supports (animation-timeline: view())`. Firefox needs a non-zero `animation-duration` ([InfoQ](https://infoq.com/news/2026/12/firefox-159-scroll-animations)).
- **Cost:** 0 KB, runs off the main thread in Chrome.
- **Fallback:** the existing IntersectionObserver reveal in `ScrollFx.tsx`.

### 4.8 Haptics
- **Support:** Chrome Android and Samsung Internet yes; iOS Safari no ([caniuse](https://caniuse.com/vibration)). Needs a prior user interaction, and does nothing in silent or Do Not Disturb mode on some devices ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/vibrate)).
- **How:** a tiny `haptics.ts` with named patterns: `tick` 6 ms, `tap` 10 ms, `thud` 25 ms, `reveal` [12, 40, 12, 40, 30], `locked` [30, 60, 30]. Replace the two inline `vibrate(8)` calls. Never vibrate on scroll or on load.
- **Cost:** ~0.2 KB. **Fallback:** silent no-op (iPhone).

### 4.9 Sound
- **How:** zzfx (1.0 KB) synthesises blips from parameters, so there are no audio files to download. Create the `AudioContext` on the first tap of a visible sound toggle. Default off; remember the choice in `localStorage`. Three sounds only: scratch grain, reveal chime, card whoosh.
- **Cost:** 1 KB. **Fallback:** off.

### 4.10 Confetti alternatives
- Replace the 70 DOM spans in `ScoreReveal.tsx`. Options: (a) a star and glyph burst on the reveal shader's own canvas (0 extra KB if 4.2 is loaded); (b) canvas-confetti (4.3 KB) with custom shapes; (c) one burst emitted from the score digits rather than rain from the top, 40 particles, 900 ms. Make the burst band-aware: a low score gets a single comic "fizzle", not a celebration.
- **Fallback:** none needed; skip it on static.

**So for AstroApocalypse:** every recipe has a zero-library fallback that is already half-built in the codebase (`ScoreReveal`, `StoryMode`, `ScrollFx`), so the tiers are a matter of choosing which version mounts, not of writing everything twice.

---

## 5. Share images and video

### 5.1 Server images (`next/og`)
- Limits from the local Next 16 docs (`app/api-reference/functions/image-response.md`): flexbox only (no grid), a subset of CSS, a 500 KB bundle cap covering JSX, fonts and images, and only ttf/otf/woff fonts. Output is a static PNG. No shaders, no blur, no animation.
- The app already has four such routes. They are the right tool for link previews (WhatsApp, Instagram DMs) and the universal fallback.

**So for AstroApocalypse:** keep `next/og` for Open Graph previews and as the fallback share card. Budget fonts carefully: one display face plus one Devanagari subset will be most of the 500 KB.

### 5.2 Client canvas images
- The real-sky canvas (4.3) can export itself with `canvas.toBlob("image/png")` at 1080×1920, with nicknames and score band drawn on via 2D text. This gives each pair a share card that is unique to their charts, which a server template cannot do cheaply.
- Avoid DOM-to-image libraries; draw the card directly on canvas (the team already does this in `orbit/render.ts`).

**So for AstroApocalypse:** the story card becomes "your actual sky", rendered on-device; the server PNG stays as the fallback and the link preview.

### 5.3 A 6-second "reveal reel"
What is established:
- `MediaRecorder` is supported on Chrome Android and Samsung Internet ([caniuse](https://caniuse.com/mediarecorder)), and Chrome 126+ can mux MP4 with it ([Chrome 126 notes](https://developer.chrome.com/release-notes/126)). Always check `MediaRecorder.isTypeSupported()`; a `true` can still fail under memory pressure ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/MediaRecorder/isTypeSupported_static)).
- WebCodecs is supported on Chrome Android, Samsung Internet 17+ and Safari 26; not Firefox Android ([caniuse](https://caniuse.com/webcodecs)).
- Instagram's documented story-share path is native-app only (Android intent, iOS URL scheme); there is no web API. Background video may be H.264, H.265 or WebM, up to 1080p and 20 s ([Meta docs](https://developers.facebook.com/docs/instagram-platform/sharing-to-stories/)). From the web, the only route is the system share sheet via `navigator.share({ files })`, which the app already uses for PNGs.

Two ways to build it:

| | A. `canvas.captureStream()` + `MediaRecorder` | B. WebCodecs via mediabunny |
|---|---|---|
| Added JS | 0 KB | 55.5 KB, loaded on tap |
| Speed | Real time: a 6 s reel takes 6 s and must stay on screen | Frame by frame; can be faster or slower than real time, never drops frames |
| Quality risk | Dropped frames if the phone stutters while recording | Deterministic |
| Output | MP4 on Chrome 126+, else WebM | MP4 (H.264) |

**Feasibility on a ₹10k phone: evidence is thin.** I found no published benchmark of in-browser H.264 encoding on entry-level MediaTek or Unisoc chips. These phones do have hardware H.264 encoders (they record camera video), but whether Chrome exposes them reliably is unverified. Also unverified: whether Instagram's share-sheet target accepts WebM from Chrome. Prefer MP4.

Recommended settings: 720×1280, 30 fps, 6 s, ~2.5 Mbps (about 2 MB), no audio track at first. Render the reel on a 2D canvas (sky, scramble, score band), not from the live WebGL view.

**So for AstroApocalypse:** ship the PNG sky card first. Add "Make it a reel" behind a button on the full tier only, using path A where `isTypeSupported("video/mp4")` is true, and test on three real budget phones before widening. If encode fails or takes over 15 s, fall back to the PNG silently. A server-rendered video is the alternative if device encoding proves flaky, at a per-render cost.

---

## 6. Deliverable

### 6.1 Recommended motion stack

| Layer | Package | Version | Gzip [measured] | Loaded |
|---|---|---|---|---|
| Page and element transitions | React `<ViewTransition>` | react 19.3.1 (installed) | 0 | always |
| Scroll storytelling | CSS `animation-timeline` | platform | 0 | always |
| Micro-interactions | CSS + existing `ds/styles.css` | — | 0 | always |
| Tier detection, haptics, scramble, scratch card, spring | own code | — | ~5 KB | result route |
| Timelines + typography | `gsap` + `gsap/SplitText` | 3.15.1 | 30.8 KB | lazy, result route |
| WebGL (sky + reveal) | `ogl` | 1.0.11 | 13.4 KB (+5 KB shaders) | lazy, lite/full tiers |
| Sound | `zzfx` | 1.4.0 | 1.0 KB | on opt-in |
| Fling stack (if rich version) | `gsap/Draggable` + `gsap/InertiaPlugin` | 3.15.1 | +15.5 KB | on demand |
| Reel export | `mediabunny` | 1.66.7 | 55.5 KB | on tap, full tier |

**Totals:** 0 KB added to the landing critical path. About 55 KB lazy on the result route. About 71 KB more only for users who open the fling stack or export a reel. Worst case 126 KB, against 177 KB of JS in the app today.

**Explicitly not adopted:** three.js / react-three-fiber (132–250 KB), Motion as main engine (37–56 KB, overlaps GSAP), Lenis (no benefit on touch), Rive / dotLottie (380–490 KB wasm), Theatre.js (stalled), Spline (1.2 MB), detect-gpu (stale data, third-party fetch), matter-js, howler, astronomy-engine.

Load pattern: `const { gsap } = await import("gsap")` inside the effect, or `next/dynamic` with `ssr: false` for the canvas components. Check the Next 16 docs in `node_modules/next/dist/docs/` before wiring dynamic imports; this Next version differs from older ones.

### 6.2 Ten signature interactions, ranked by wow per KB

| # | Interaction | Added KB | Where | Implementation notes |
|---|---|---|---|---|
| 1 | **Scratch-card reveal** | ~1.5 | free result, paid unlock | Recipe 4.1. Highest novelty for the least code. Button fallback for accessibility. Only ever covers server-sent values. |
| 2 | **Haptic + sound vocabulary** | ~1.2 | everywhere | Recipes 4.8, 4.9. One `haptics.ts`; sound opt-in. Makes every other effect feel physical on Android. |
| 3 | **Shared-element morphs** | 0 | form → reading → result | Wrap the two nickname chips and the score card in `<ViewTransition name>`. The chips fly from the form into the result header. |
| 4 | **Scroll-scrubbed kootas** | 0 | report | Recipe 4.7. CSS only, compositor-driven. |
| 5 | **Decode text** | ~0.6 | reading overlay, roast lines | Recipe 4.4. Replace the plain list in `StarReveal.tsx`; values resolve from glyph noise into real chart facts. |
| 6 | **Burst from the digits** | 0–4 | paid reveal | Recipe 4.10. Band-aware: celebration, shrug or fizzle. Replaces DOM confetti. |
| 7 | **Real sky of both charts** | ~16 (OGL shared) | reading overlay, result hero, share card | Recipe 4.3. The single most on-brand effect: the sky is theirs. Also the source of the share image. |
| 8 | **Cosmic reveal shader** | ~2 (OGL shared) | paid unlock | Recipe 4.2. One 1.6 s moment; context destroyed after. |
| 9 | **Verdict slam** | 30.8 (GSAP shared) | result, share reel | Recipe 4.5. Split by words. CSS stagger fallback. |
| 10 | **Fling deck + reel export** | 2–15 and 0–55 | roast cards, share | Recipes 4.6 and 5.3. Both on demand, both full tier first. |

Items 1–6 total under 8 KB and need no library. Ship those first; they would already change how the product feels.

### 6.3 Device-tier strategy

```
static  if  prefers-reduced-motion
        or  connection.saveData
        or  deviceMemory <= 2
        or  no WebGL2 and no animation-timeline support
lite    if  deviceMemory == 4 (or unknown on non-Chromium)
        or  hardwareConcurrency <= 4
        or  battery < 15% and not charging
full    otherwise
then    any canvas effect that averages > 24 ms/frame over its first 20 frames
        halves its resolution once, then drops to the tier below
```

| | static | lite (the ₹10k phone) | full |
|---|---|---|---|
| Transitions | instant / opacity only | View Transitions | View Transitions |
| Scroll story | IntersectionObserver fade | CSS scroll timelines | CSS scroll timelines |
| Sky | inline SVG ring | 2D canvas, 150 stars, 0.75× DPR | OGL, 600 stars, twinkle, tilt |
| Score reveal | number shown | scratch card + CSS wipe | scratch card + shader |
| Typography | plain | CSS word stagger | GSAP SplitText |
| Roast cards | tap-through | own-spring fling | fling with inertia |
| Haptics / sound | off | haptics on, sound opt-in | same |
| Share | server PNG | client sky PNG | sky PNG + optional reel |
| JS added | ~3 KB | ~8 KB | ~55 KB (+ on-demand) |

The lite tier never downloads GSAP or OGL. That is the point: the phone that can least afford the bytes gets the fewest.

Field checks to add: tier chosen, average frame time per effect, effect downgraded (yes/no), INP. Send through the existing `track.ts`. Review after the first week and move the thresholds.

---

## 7. What I could not verify

- Tech stacks of the 2026 Awwwards winners (the listing page carries no tags).
- Alex Russell's 2026 device and budget baseline (primary source blocked; only a summary was readable).
- India's installed-base RAM and chipset distribution (only shipment share by vendor was found).
- Any data on scratch-card engagement in Indian apps.
- In-browser H.264 encode speed on entry-level chips, and whether Instagram accepts WebM through Chrome's share sheet.
- Rive versus Lottie runtime frame-rate benchmarks from a neutral party (only Rive's own claims).
- Spline's optimisation guidance (page failed to load); the 1.2 MB runtime figure is measured.
- Frame rates of the proposed shaders on real ₹10k hardware. Nothing here was run on a phone.

---

## 8. Top 10 recommendations

1. **Build `useMotionTier()` and the frame-time governor first.** Every effect depends on it, and it costs 40 lines.
2. **Ship the six zero-library interactions (scratch card, haptics, view-transition morphs, scroll-scrubbed kootas, decode text, digit burst) before adding any package.** Under 8 KB total.
3. **Make the scratch card the signature free-result moment,** drawn only from server-sent values, with a button fallback.
4. **Build the real-sky canvas from engine longitudes** and reuse it three times: reading overlay, result hero, share card.
5. **Use OGL, not three.js,** for the two WebGL moments: 13 KB against 132 KB, and tear down the context after each.
6. **Use GSAP core + SplitText as the only animation library,** lazy-loaded on the full tier. Licence is free for this use; record the licence link in the repo.
7. **Do not add Lenis, Motion, Rive, Lottie, Theatre.js or Spline.** Each either duplicates the platform, does nothing on touch, or costs more than the whole app.
8. **Replace the server-template story card with the on-device sky PNG,** keeping `next/og` for link previews and fallback.
9. **Treat the video reel as an experiment:** full tier only, MP4 only, 720×1280 at 30 fps for 6 s, silent fallback to PNG, tested on three real budget phones before rollout.
10. **Instrument before polishing:** log tier, frame time, downgrades and INP from real Indian sessions and retune thresholds after week one.
