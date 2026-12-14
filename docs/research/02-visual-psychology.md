# 02: Visual psychology and "not AI" design

Researcher R2, 14 Dec 2026. Covers: what reads as AI-made, what reads as human-made and Indian, the visual psychology
of this product, motion on low-end Android, and three art directions with a ranking.

**How this was done.** 41 web searches and about 95 page reads, plus local measurements of library and font
sizes (npm packages, gzip -9, esbuild) and a read of the current build's tokens and layout. The shared search budget
ran out before every brand on the list was covered, so section 7 lists what was not researched. Where a claim is my
own design judgment or prior knowledge, it is marked **[judgment]** or **[unsourced]**.

---

## 1. What makes a site read as "AI-made" in 2025-2026

### 1.1 The tell list is specific, and designers agree on it

Six independent write-ups name nearly the same items:

| Tell | Named by |
|---|---|
| Inter (or system-ui) as the unchosen font | [925 Studios, Jun 2026](https://www.925studios.co/blog/ai-slop-design-tells), [Alan West, DEV](https://dev.to/alanwest/why-every-ai-built-website-looks-the-same-blame-tailwinds-indigo-500-3h2p), [Canatselis, Jul 2026](https://world.hey.com/kostac/spot-the-slop-a-ui-designer-s-guide-to-fixing-ai-defaults-4c448c9c), [CodeMySpec, Jul 2026](https://codemyspec.com/blog/vibe-coded-websites-look-the-same) |
| Indigo/purple-to-blue gradient on hero, headline text and CTA | all of the above, plus [Fountain Institute](https://pages.thefountaininstitute.com/posts/7-tells-that-a-ui-is-ai-generated) |
| Dark page with neon accents and aurora glow | Fountain Institute (tells 1 and 2), [Brainy Papers, May 2026](https://brainy.ink/paper/why-every-saas-looks-the-same-2026) |
| Centred hero, small pill badge above the headline, "Get Started" button | CodeMySpec, 925 Studios, [ux-skill ban list](https://github.com/Laith0003/ux-skill/wiki/Anti-AI-slop-ban-list) |
| Three identical cards in a row, each with a centred icon | 925 Studios, Alan West, CodeMySpec, ban list |
| Everything in a card, cards inside cards | Fountain Institute (tell 5) |
| Emoji as icons, in nav and headings | Fountain Institute (tell 3), CodeMySpec, ban list |
| Uniform softness: `rounded-2xl`/`3xl`, one drop shadow everywhere, frosted glass | CodeMySpec, Canatselis ("uniform everything"), ban list (one glass element per page at most) |
| Coloured left-edge accent bar on cards; status dots on everything | Fountain Institute (tells 6 and 7), Canatselis |
| Soft gradient blobs, abstract-shape hero illustration, floating figures | [Donska, Built In, Nov 2026](https://builtin.com/articles/ai-design-slop-era), ban list ("floating decorative shapes") |
| Fixed section order: hero, features, social proof, pricing, FAQ, footer | CodeMySpec |
| Copy: "Empower", "Unlock", "Seamless", "Build faster. Ship smarter." | 925 Studios, CodeMySpec, ban list |
| Motion: fade-up on every element, parallax on several, glow, linear easing | ban list |

The cause is documented. Tailwind UI's demo buttons were `bg-indigo-500`; that code spread through tutorials and
templates and into training data, and Tailwind's creator publicly half-apologised for it in August 2025
([Alan West](https://dev.to/alanwest/why-every-ai-built-website-looks-the-same-blame-tailwinds-indigo-500-3h2p)).
Anthropic calls the general effect distributional convergence: with no direction, a model samples the safe middle of
its training data ([Anthropic, Nov 2025](https://claude.com/blog/improving-frontend-design-through-skills)).

From the brief's own list, I found named sources for purple gradients, dark + neon, glassmorphism, Inter, the centred
hero + pill, three-card rows, emoji icons, blobs and over-rounding. I found **no** source that names DM Sans, sticker
mascots or "Lovable/v0/Framer look" as tells in those words; CodeMySpec says only that v0, Lovable and Bolt all
default to the same React + Tailwind + shadcn stack. Treat those three as plausible, not proven.

**So for AstroApocalypse:** turn the table above into a lint list and enforce it in CI: no `border-radius` above 4px
outside one named exception, no `backdrop-filter`, no `linear-gradient` on text or buttons, no emoji in JSX, no
element with both a border and a soft shadow, no three-up equal grid.

### 1.2 There is a second wave: the "escape" fonts and palettes are now defaults too

CodeMySpec observes that prompting page by page only trades one cluster for another, and names the new one: cream,
serif, terracotta. Anthropic's own published guidance tells models to avoid Inter and suggests specific
replacements, including **Bricolage Grotesque** and **JetBrains Mono**, and notes that Space Grotesk already recurs
as a default ([Anthropic](https://claude.com/blog/improving-frontend-design-through-skills)). Any tool following that
guidance converges on the same handful of "distinctive" fonts. The Linear look followed the same path earlier: a
2023 essay proposed a squint test on four near-identical dark, glowing sites
([Ginn, The Linear effect](https://rectangle.substack.com/p/the-linear-effect)).

**So for AstroApocalypse:** choosing "a different font" is not enough. Pick references a model would not reach by
itself (section 2), and write them into one design file every page must cite.

### 1.3 Audit: why the current build reads as AI

I read `apps/web/src/styles/tokens.css` and `src/app/layout.tsx`.

| Current choice | Why it reads as generated |
|---|---|
| Bricolage Grotesque display + JetBrains Mono numbers | Both are on Anthropic's published list of suggested fonts (1.2). The type stack is literally the list an AI assistant is told to pick from. |
| DM Sans body | A neutral geometric sans in the same family of defaults as Inter **[judgment]**; no source names it. |
| Near-black `#0B0B0F` + lime `#C6F432` + pink | Dark + neon is the Fountain Institute's first tell. The same pairing (`#D2FF00` on `#111112`) is on a Nov 2025 Awwwards Site of the Day ([Lando Norris](https://www.awwwards.com/sites/lando-norris)), so it is trend-following, not ours. |
| Hard offset shadows on every surface (`--elev-1` to `--elev-4`; `--elev-*` appears on 45 CSS lines) | The neo-brutalist kit look, applied uniformly. Canatselis's "uniform everything". |
| Radii of 16, 24, 32px and pills (33 pill or `rounded-full` lines in components) | CodeMySpec's "overly soft styling". |
| A mascot shipped as 12 SVG poses | Sticker mascot. No direct source, but see 3.5 on how much a real character system costs. |
| Landing feature grid (per `docs/ux-research.md`) | The three-up card row. |

Nothing in the palette or type says India, astrology or humour. Remove the logo and it could be a crypto wallet.

**So for AstroApocalypse:** this is a full replacement of tokens, type and layout grammar, not a re-skin. Keep the
token architecture (roles, contrast script), replace every value.

### 1.4 Gen Z does punish AI-looking work, with caveats

- 74% of 901 US and Canadian Gen Z respondents react negatively on realising marketing was AI-made, and 72% have acted
  on it: unfollowed (50%), stopped buying (43%)
  ([Rival Technologies press release, Aug 2026](https://www.marketingdive.com/press-release/20260812-the-ai-backlash-nearly-three-in-four-gen-z-have-punished-a-brand-over-ai-m-1/)).
  The release says the objection is mostly about jobs and unpaid artists, less about looks.
- 66% of US adults aged 18-29 view AI in ad creation negatively; 73% of Gen Z say AI-made people or voices in ads are
  unacceptable ([Bentley-Gallup via EMARKETER, Aug 2026](https://www.emarketer.com/content/gen-z-ai-ad-skepticism-puts-brand-authenticity-under-microscope)).
- Spotify dropped Wrapped 2024's AI-heavy approach. The 2025 edition was described by its marketing lead as
  handmade, with cut-outs and doodles ([Hypebeast, Dec 2025](https://hypebeast.com/2025/12/spotify-wrapped-2025-marc-hazan-interview));
  2026 went to gamification ([Fast Company, Dec 2026](https://fastcompany.com/91650768/spotify-wrapped-2026-inside-the-design)).

**Evidence is thin for India.** Both surveys are North American and one is a vendor press release. I found no Indian
survey on AI-looking design.

**So for AstroApocalypse:** two actions. (a) No AI-generated imagery anywhere, including share cards and ads. (b) The
roasts are LLM-written, which is the exact thing these respondents dislike, so say it first and plainly on the
result screen: maths by Swiss Ephemeris, jokes by a machine. Hiding it is the risk.

### 1.5 Polish itself now reads as machine-made

A Dentsu art director on why brands post deliberately rough work: "perfect curation feels fake"
([Marketing Brew, 2024](https://www.marketingbrew.com/stories/2024/03/01/why-brands-are-embracing-the-graphic-design-is-my-passion-look)).
Instagram's India year-in-review names a lo-fi digi-cam look as what Gen Z adopted in 2025
([Meta, Dec 2025](https://about.fb.com/news/2025/12/what-kept-india-scrolling-in-2025/)). Swiggy launched Toing with
handwritten cardboard billboards, where the cheap look was the message
([exchange4media, Jul 2026](https://www.exchange4media.com/out-of-home-news/how-brands-are-using-billboards-to-drive-social-media-chatter-156186.html)).
One UX writer notes that AI handles "digital" styles better than organic, expressive ones
([Brennan, UX Collective, Sep 2026](https://uxdesign.cc/how-to-de-slopify-your-designs-4c40c57c1dc9)).

**So for AstroApocalypse:** build in visible imperfection that code can produce reliably: ink misregistration, stamp
rotation that varies per render, halftone grain from a baked 5 KB tile, hand-set looking type. Avoid imperfection
that needs a human hand unless a human is hired to draw it.

---

## 2. What reads as human-made, Indian and current

### 2.1 Desi maximalism is the documented Gen Z direction, and it works when it is structured and specific

- Open magazine's 2026 youth issue describes Gen Z style as desi maximalism: heirloom pieces mixed with Western
  cuts ([Open, Apr 2026](https://openthemagazine.com/india/youth-issue-2026-gen-z-style-is-a-celebration-of-hybrid-identities)).
- afaqs lists twelve new premium brands using loud packaging and desi cues, with names like Kaaram OK Please,
  Ghaslet and Biskutt ([afaqs, Nov 2026](https://www.afaqs.com/news/brands/minimalism-vs-maximalism-is-premium-losing-colour-not-in-india-12783747)).
  The article gives no sales data.
- Gen Z brands put Devanagari on the product itself, for example Gully Labs sneakers
  ([Buzzincontent, Apr 2026](https://www.buzzincontent.com/content-culture/desiness-reimagined-how-gen-z-brands-are-rewriting-the-rules-of-indian-identity-11720107)).
- Two Landor strategists argue Indian design prefers "density over emptiness", and that maximalism should be run as
  a system, not as decoration ([Branding in Asia, Nov 2025](https://www.brandinginasia.com/the-logic-of-more-the-evolution-of-maximalism-in-india/)).
  This is an agency think piece.
- Desi kitsch (truck art, calendar prints, enamel signs) is returning in young urban homes; a stylist's line: "In
  India, kitsch doesn't need reinvention" ([Deccan Chronicle, Nov 2025](https://www.deccanchronicle.com/tabloid/hyderabad-chronicle/desi-kitsch-art-back-in-vogue-1915494)).
- The condition for it working: references should be used as a springboard, with depth, "not used just for the sake
  of it" ([It's Nice That, Apr 2024](https://www.itsnicethat.com/articles/the-view-from-mumbai-indian-packaging-graphic-design-300424)).
  Bombay Sweet Shop (studio Please See//) draws on Rani Bagh's plants and animals and South Mumbai Art Deco, which
  are specific places, not "India" in general. Subko uses a tri-script lock-up, a real local sign convention.

**So for AstroApocalypse:** choose one specific Indian printed object as the system (an almanac, a station board, a
truck tailboard) and take its real rules: grid, ink count, lettering. Do not collage "Indian motifs".

### 2.2 The panchang and wall almanac: the closest honest reference for this product

Kalnirnay, a calendar-almanac combining the Gregorian calendar with the panchang, sells about 18-20 million copies a
year ([The Juggernaut](https://thejuggernaut.com/kalnirnay-indian-calendar-almanac-panchangam-astrology),
[AIGA Eye on Design](https://eyeondesign.aiga.org/in-the-70s-kamal-shedges-lettering-became-an-indispensable-part-of-life-and-culture-in-india/)).
Its chunky logo and Devanagari numerals were lettered by Kamal Shedge in the 1970s and are essentially unchanged.
Shedge's method is useful: letterforms built with ruler and set-square, with one playful substitution per title (a
fish replacing a dot). The Juggernaut says it is as common as a wall clock in Maharashtra; I did not verify reach
outside Maharashtra, and other regions have their own almanacs **[unsourced]**.

**So for AstroApocalypse:** the almanac is already an astrology object in the user's home, it is a grid of real
computed data (tithi, nakshatra), and no Western astrology app can copy it. Use its grid, two-ink printing and
Devanagari numerals as the layout system. Render today's real panchang from the engine in the first viewport.

### 2.3 Truck art: the native roast format is the two-line couplet

Most text on trucks is one-to-four-line shayari, often funny, on love, fate and loneliness. Documented lines include
"Horn OK Please", "Buri nazar wale tera munh kaala" and "Hans mat pagli, pyaar ho jayega"
([Sahapedia](http://www.sahapedia.org/what-does-truck-say-decoding-south-asian-truck-literature)). Painters keep a
diary of stock couplets for owners to choose from. Each state has its own lettering style, and colour combinations
are described as "bizarre" by a collective that sells truck painters' work
([Homegrown, 2021](https://homegrown.co.in/article/802052/this-collective-is-taking-indias-unique-truck-art-to-the-world)).
The same Sahapedia piece records caste and community pride slogans and religious symbols on trucks.

**So for AstroApocalypse:** make the shareable roast a two-line rhyming couplet. It is short, screenshot-sized and
already a format people read aloud. Exclude the caste, community and religious content that real trucks carry, and
avoid gendered lines like "pagli".

### 2.4 Hand-painted signs and film posters: title is the picture

Bollywood posters keep text minimal and let the title dominate; titles often appear in two or three scripts on one
sheet (Mughal-e-Azam: Hindi, Urdu, English)
([Science and Media Museum](https://blog.scienceandmediamuseum.org.uk/decoding-the-bollywood-poster/)).
HandpaintedType has digitised Delhi sign painters' lettering since 2010; its fonts are free for non-commercial use
or paid ($50 for Painter Kafeel), so they are **not** OFL
([Huck](https://huckmag.com/art-and-culture/art-2/handpainted-type)).

**So for AstroApocalypse:** treat each result as a film title: the two names, set huge, are the artwork. Do not use
HandpaintedType fonts without buying a licence; use OFL faces from 3.3.

### 2.5 Matchbox labels: free recombination of a small set of parts

Indian matchbox labels recombine colour, text and image freely, with animals and everyday objects as brand marks
(Bull, Bison) ([UX Collective](https://uxdesign.cc/the-humble-yet-exquisite-indian-matchbox-87fdcca1030a)). I found
no source on their printing method or colour count.

**So for AstroApocalypse:** a matchbox-label generator suits the 27 nakshatras or 12 rashis: one border, one object,
one name, two inks, rendered from a seed so every pair gets a label that looks printed for them.

### 2.6 Amar Chitra Katha: a usable print grammar, with a warning

ACK was hand-coloured from a 26-colour palette, with a caption box in a plain narrative voice, and reports over 100
million copies sold. It is also criticised for skin colouring, body types and a brahminised worldview
([Scroll](https://scroll.in/article/967163/krishna-remembering-anant-pais-iconic-amar-chitra-katha-comic-book-published-50-years-ago)).

**So for AstroApocalypse:** borrow the caption box and the limited flat palette. Do not draw gods, human bodies or
skin. The grahas are worshipped deities for many users (Shani in particular) **[unsourced]**, so graha-as-cartoon
characters would collide with the no-religion-jokes rule. This rules out a planet mascot cast.

### 2.7 Indian brands: what each one actually teaches

| Brand | Evidence | Lesson |
|---|---|---|
| Zepto | Every creative follows a codified purple hex, font and kerning; voice is hero and magician with some jester; "We didn't want to go full humour and become crass." A paired billboard with Shaadi.com drew 250+ brand reactions in 24 hours ([Inc42, Sep 2025](https://inc42.com/features/zepto-brand-engine-keeps-its-10-minute-promise-alive), [e4m](https://www.exchange4media.com/out-of-home-news/how-brands-are-using-billboards-to-drive-social-media-chatter-156186.html)) | One colour and one voice, held rigidly; the joke is built to be photographed. |
| Swiggy (Toing) | Handwritten cardboard boards (e4m, above) | Low production can be the idea. |
| CRED NeoPOP | Aim: screens you would frame on a wall; "3-dimensional buttons floating in space" ([Homegrown](https://homegrown.co.in/article/806427/cred-s-new-design-philosophy-channels-the-unbridled-creative-spirit-of-the-neo-pop-art-movemen), [CRED](https://cred.club/neopop)) | Tactile buttons are a proven Indian premium signal, but hard-shadow blocks are now CRED's and four years old. |
| Bombay Sweet Shop, Subko | 2.1 | Specific local sources; multi-script lock-ups. |

I did not get to Blinkit, Zomato, Boat, Bewakoof, The Souled Store, Nykaa's Gen Z lines, Rare Rabbit or Snitch.

**So for AstroApocalypse:** write a one-page brand code like Zepto's (two inks, three fonts, stamp angle range,
voice) and reject any screen that breaks it.

### 2.8 Meme-page, brainrot and nostalgia codes

- Instagram India 2025: lo-fi digi-cam look, nostalgia for Wake Up Sid and Yeh Jawaani Hai Deewani, the "Vishal Mega
  Mart" meme, India's Got Latent ([Meta](https://about.fb.com/news/2025/12/what-kept-india-scrolling-in-2025/)).
- Brainrot marketing is short, absurd, self-aware and text-on-image; the source reports no results and warns that
  trends expire fast ([TechTarget](https://www.techtarget.com/whatis/feature/Brainrot-marketing-examples)).
- The only article I found on desi Gen Z meme style is from 2019 (irony, obscure context)
  ([Vice](https://vice.com/en/article/what-it-all-memes-for-desi-gen-z)). Evidence here is old and thin.

**So for AstroApocalypse:** keep meme references in the copy, which the LLM can refresh weekly, and out of the
visual system, which must last a year. The visual system should make any line of text look like a screenshot from
us.

### 2.9 Global references

| Reference | What the source says | Take |
|---|---|---|
| Co-Star | Black and white, words as content, founder says it "feels like paper"; critique finds small type and unclear share actions ([34th Street](https://www.34st.com/article/2019/01/costar-app-astrology-horoscope-aesthetic-minimalism-tech-social-media-banu-guler), [Pratt, 2024](https://ixd.prattsi.org/2024/09/design-critique-co-star-ios-app/)) | Text-first works for astrology. Fix its faults: large type, share on every result. |
| Spotify Wrapped | Shared 630M+ times in a year; 2026 is built so "you drive the car"; receipt-style layout and trading cards; becomes "wallpaper of the internet" ([Fast Company](https://fastcompany.com/91650768/spotify-wrapped-2026-inside-the-design)). 2024 used one bespoke typeface as the main graphic ([It's Nice That](https://itsnicethat.com/features/spotify-wrapped-2024-graphic-design-041224)) | Type as the image; a document format (receipt) as the share unit; user-paced. |
| Teenage Engineering | Monospace everywhere, five colours, 1px black grid gaps, animated feedback ([Crosley guide](https://blakecrosley.com/guides/design/teenage-engineering); hex values are that author's, not official) | Constraint reads as confidence. A machine can be playful. |
| Duolingo | Fewest details needed, exaggeration near caricature, clear silhouettes; the character cast took about 18 months ([Duolingo 2020](https://blog.duolingo.com/shape-language-duolingos-art-style/), [Duolingo 2020](https://blog.duolingo.com/building-character/)) | A character system is a long, staffed project. |
| Linear | Copied until indistinguishable (1.2) | Do not reference it. |
| Lando Norris site | Awwwards Site of the Day, Nov 2025; WebGL + GSAP; lime on near-black ([Awwwards](https://www.awwwards.com/sites/lando-norris)) | Our current palette is this trend. |

Not researched: Arc, The Pattern's visuals, the Awwwards Site of the Year 2025/2026 winner.

---

## 3. Visual psychology for this product

### 3.1 Colour in India

An Indian marketing column gives the common associations: red for weddings, auspicious occasions and sales urgency;
yellow for auspiciousness, learning and festivals; blue for calm and trust, with a Krishna link; purple for luxury
and spirituality; white for purity but also mourning in many regions
([exchange4media, 2024](https://www.exchange4media.com/marketing-news/decoding-colour-psychology-influencing-consumer-behaviour-in-india-137214.html)).
It is one author's opinion with no data. I found nothing rigorous on saffron or peacock blue.

**[judgment]** Three consequences:
- Kundli matching is a pre-wedding ritual, so the wedding-card pair of red and haldi yellow signals "match" directly,
  with no stars or galaxies.
- Saffron is tied to religious and political identity; a product that bans religion jokes should not wear it as its
  brand colour. I could not source this in the session.
- Purple gradients and star fields mean "astrology app" and "AI site" at once (1.1), so they are doubly out.

**So for AstroApocalypse:** signal astrology with Indian astrology's own artefacts: the North Indian diamond kundli
chart as the core graphic, the panchang grid, Devanagari numerals, 36 as a recurring number. No zodiac wheel, no
constellations, no crystal ball, no purple.

### 3.2 The category already looks a certain way, and it is distrusted

Astrology apps in India are criticised for sensational claims, timer-billed chats and dependency
([The Revealer, Apr 2026](https://therevealer.org/why-young-indians-are-turning-to-astrology-apps-for-answers/)).
Gen Z is reported as over 60% of astrology-app users, with about 80% of their questions on relationships
([Astroyogi report via Republic, Jan 2024](https://www.republicworld.com/tech/apps/genz-accounts-for-60-user-base-on-astrology-apps-report);
a vendor's own figures).

**So for AstroApocalypse:** look like the opposite of a consultation marketplace: no astrologer portraits, no
wallet, no timers, one flat price printed like a ticket price. The design should make "this is a joke with real
maths" obvious in one second.

### 3.3 Typography for Hinglish

- Most Hindi-Urdu speakers studied write in Roman script because it is easier or more accepted online
  ([Karamali, University of Washington, 2026](https://digital.lib.washington.edu/researchworks/items/988a7873-f27c-472a-a153-da0953ee301e);
  abstract only, sample size not given).
- Rules for mixing scripts: same point size as sentence-case Latin; more leading for Devanagari; never fake a
  headline bar on Latin letters; never letter-space Devanagari, since it breaks the top line; no faux italics
  ([Alphabettes](https://www.alphabettes.org/devanagari-typography-101-a-guide-for-typesetting-with-latin/)). Hindi
  body text wants line-height around 1.7-1.8 ([Made Good Designs](https://madegooddesigns.com/?p=192324)).
- Anek, by Ek Type, covers nine Indian scripts plus Latin, designed together, in 8 weights and 5 widths
  ([Google Design](https://design.google/library/anek-multiscript)).

Measured woff2 sizes from Fontsource packages (all OFL-1.1, checked in each `package.json`):

| Font | Latin subset | Devanagari subset |
|---|---|---|
| Rozha One 400 | 18 KB | 73 KB |
| Yatra One 400 | 16 KB | 72 KB |
| Teko variable (wght) | 15 KB | 64 KB |
| Akshar variable (wght) | 22 KB | 45 KB |
| Gajraj One 400 | 9 KB | 28 KB |
| Anek Latin variable (wght) | 45 KB | n/a |
| Anek Devanagari static 800 | 18 KB | 85 KB |
| Anek Devanagari variable (wght) | 46 KB | **258 KB** |
| Anek Devanagari variable (wght + wdth) | 114 KB | **726 KB** |
| Hind 400 | 16 KB | 75 KB |
| Mukta 400 | 20 KB | 99 KB |
| Baloo 2 variable | 33 KB | 115 KB |
| Martian Mono variable (wght) | 24 KB | n/a |
| Modak 400 | 34 KB | 141 KB |

**So for AstroApocalypse:**
- All running copy in Roman-script Hinglish. Devanagari is a display accent only: a fixed list of about 12 words and
  the numerals ०-९.
- Subset the Devanagari display font to exactly those glyphs at build time (`pyftsubset`); I expect under 15 KB but
  did not measure it. Never ship the variable Anek Devanagari file.
- Never auto-transliterate a user's nickname into Devanagari; the errors would be the screenshot.
- Share cards are rendered with `next/og` (found in `src/lib/features/card.tsx`). I believe its renderer does not
  shape Devanagari conjuncts correctly **[unsourced, test before relying on it]**, so put Devanagari words on cards
  as pre-outlined SVG paths.
- Hinglish reads as North Indian. Anek's other scripts let the same card set one headline word in Tamil, Telugu,
  Kannada or Bangla later without changing the system.

### 3.4 Toy versus form

- Spotify's 2026 Wrapped is explicitly user-driven: swipe to set pace, visuals that move with the finger (Fast
  Company, above).
- A designer's case for depth on controls: buttons that look pressable signal "tappable" and add delight
  ([Rudberg, Oct 2025](https://blog.maxrudberg.com/buttons/)). Smashing adds the limit: put tactility on a few
  components only, and never rely on blur on weak devices
  ([Smashing, Dec 2026](https://smashingmagazine.com/2026/12/moving-beyond-flat-design-interactive-experiences)).
- AI-built UIs show everything at once and have no designed states (Canatselis, 1.1).

**So for AstroApocalypse:** the first viewport holds one object the thumb can act on within a second (tear a
calendar leaf, pull a lever), and it already shows a real computed fact for today. Birth details are asked one at a
time as steps of that object, never as a stacked form. Exactly one control per screen gets physical depth.

### 3.5 Faces and characters: weaker evidence than usually claimed

The commonly cited study: a cereal mascot making eye contact raised brand trust by 16% and connection by 28%, n=63
([Live Science, 2014](https://www.livescience.com/44621-why-characters-on-cereal-boxes-stare-at-you.html)). It comes
from Brian Wansink's Cornell lab, much of whose work was later retracted **[unsourced here; check before citing
it]**, so I would not build on it. Duolingo's cast took about 18 months of iteration (2.9). I found no study on
characters and sharing.

**So for AstroApocalypse:** no mascot at relaunch. The characters are the two people named on the card. If a
character is wanted later, commission a human illustrator and budget months.

### 3.6 Curiosity gaps, honestly used

The information-gap model: curiosity rises with the question's **importance** to the person, its **salience** in
the moment and **surprise**; and people avoid information they expect to be bad news. Tested in five experiments,
N = 2,361 ([Golman, Loewenstein, Molnar, Saccardo, 2021](https://www.cmu.edu/dietrich/sds/docs/golman/the-demand-for__and-avoidance-of__information.pdf)).

**So for AstroApocalypse:**
- Salience: keep the sealed score on screen as a physical object (an envelope, a stamped box) through the whole free
  result, not a blurred number. Rule 2 stays intact: nothing about the score reaches the browser.
- Importance: put both names on the seal.
- Avoidance: if the free roast reads as doom, some users will not want the number. Every free result should include
  one true, specific strength, so the sealed answer could plausibly be good.

### 3.7 What makes a screenshot post-worthy

- People share what is relevant to themselves or to someone they know; this held across topics in studies with over
  3,000 participants ([Cosme, Falk and colleagues, 2022, via Annenberg](https://www.asc.upenn.edu/news-events/news/what-makes-us-share-posts-social-media)).
- Instagram's head tells creators to make things people would "send to a friend"
  ([Social Media Today, Jul 2024](https://www.socialmediatoday.com/news/instagram-chief-reiterates-that-sends-are-now-a-key-focus/720531/)).
- Wrapped's lead on why it travels: people share what shaped their year, "not just metrics" (Hypebeast, above); a
  Gen Z analysis lists identity, stats and rank comparison ([The GenZer, Dec 2025](https://thegenzer.substack.com/p/its-a-wrapped-analysing-spotifys)).
- Zepto's paired billboards worked as a two-party joke built to be photographed (2.7).

**[judgment]** A card spec that follows from this:
1. Both nicknames are the largest type on the card. The other person's name is what makes it a send.
2. One claim, seven words or fewer, readable at feed-thumbnail size.
3. A fixed, recognisable frame (the document format) so a cropped screenshot is still ours.
4. Two inks plus paper, so it survives WhatsApp compression and looks nothing like the dark feed around it.
5. A free card that is complete without the score: roast line plus a "sealed" stamp. Never a number or digit count.
6. Three sizes: 9:16 story, 4:5 feed, 1:1 for WhatsApp. Keep text out of roughly the top and bottom 250 px of the
   story size **[unsourced; verify against current Instagram UI]**.
7. "For entertainment only" and the URL inside the frame, set as part of the document, not a footer afterthought.

---

## 4. Motion on low-end Android

### 4.1 The device and the budget

In Q2 2026 the US$100-200 band was 46.8% of Indian smartphone shipments, Apple had 8.5% of units, and the average
selling price hit a record US$315
([IDC, Aug 2026](https://www.idc.com/resource-center/press-releases/india-smartphone-shipments-decline-q2-2026/)).
A summary of Alex Russell's 2026 baseline gives 9 Mbps down, 100 ms round trip and a Samsung Galaxy A24 4G as the
test phone ([daily.dev summary](https://daily.dev/posts/the-performance-inequality-gap-2026-mf7glsoqh)); the
[original](https://infrequently.org/2025/11/performance-inequality-gap-2026/) could not be fetched, so I have no
byte budget from it.

**So for AstroApocalypse:** test every animation on a US$120-150 Android phone with 4x CPU throttle as the floor.
My proposed budget: 15 KB gzip of animation JavaScript in total, 100 KB of fonts **[judgment]**.

### 4.2 What the platform now gives for free

- CSS scroll-driven animations (`animation-timeline: scroll()` / `view()`) became Baseline newly available on 27 Oct
  2026 when Firefox 159 shipped; Chrome has had them since 115 (2023), Safari since 26 (2025)
  ([InfoQ, Dec 2026](https://infoq.com/news/2026/12/firefox-159-scroll-animations)). Wrap them in
  `@media not (prefers-reduced-motion)` ([WebKit](https://www.webkit.org/blog/17101/a-guide-to-scroll-driven-animations-with-just-css/)).
- CSS scroll-triggered animations (`animation-trigger`) are in Chrome 145 only
  ([Chrome, Dec 2025](https://developer.chrome.com/blog/scroll-triggered-animations)); use as enhancement.
- Same-document View Transitions are Baseline newly available since Firefox 144, Oct 2025
  ([Chrome](https://developer.chrome.com/blog/view-transitions-in-2025)). In the installed Next 16.5.1 they work in
  the App Router with React's `<ViewTransition>` and no config flag (local docs:
  `node_modules/next/dist/docs/app/guides/view-transitions.md`; the flag was removed in 16.3.0). The public Next
  page I fetched still calls it experimental and is out of date for this repo.
- `navigator.vibrate` needs a prior user gesture and is not Baseline
  ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/vibrate)). It works in Chrome on Android and not
  in iOS Safari **[unsourced]**, which suits a 90% Android audience.

**So for AstroApocalypse:** default to CSS and the Web Animations API. Use view transitions for the one move that
matters: the form leaf becoming the result document, and the result becoming the share card.

### 4.3 Library costs

Sizes marked M are my measurements (minified, gzip -9, Dec 2026 versions); others are vendor figures.

| Library | Cost | Notes |
|---|---|---|
| CSS scroll-driven, view transitions | 0 KB | 4.2 |
| Motion `animate` mini | 3.1 KB vendor; 3.2 KB M | Runs transform and opacity through WAAPI, off the main thread ([Motion](https://motion.dev/docs/gsap-vs-motion), vendor claim, no independent benchmark). MIT. |
| Motion mini + `scroll` | 6.4 KB vendor; 6.6 KB M | |
| Motion full `animate` + scroll + spring + stagger | 24-27 KB vendor; 32.4 KB M | |
| rough-notation | 3.9 KB M | Hand-drawn circles and underlines in SVG. |
| Lenis 1.3 | 6.1 KB M | Smooth scroll; see 4.4. |
| canvas-confetti 1.9 | 6.7 KB M | |
| OGL (Renderer, Program, Mesh, Triangle) | 12.4 KB M | Enough for one full-screen shader. |
| matter-js 0.20 | 25.2 KB M | 2D physics. |
| GSAP 3.15 core | 27.3 KB vendor; 27.7 KB M | Free since Webflow bought it, but closed source, with a licence clause against Webflow competitors (Motion's page; read GSAP's licence directly). Main-thread. |
| GSAP + ScrollTrigger | 44.2 KB vendor; 45.3 KB M | Flip +9.5 KB M, SplitText +3.6 KB M. |
| anime.js 5 full bundle | 44.4 KB M | Tree-shakeable; real use is lower. |
| lottie-web 5.13 | 74.3 KB M (light build 45.3 KB M) | Plus each animation's JSON. |
| dotLottie web 0.83 | 30.5 KB JS + 481 KB wasm M | |
| Rive canvas-lite | 222 KB brotli per [Rive docs](https://rive.app/docs/runtimes/runtime-sizes.md) (canvas 567 KB, WebGL2 648 KB) | npm files I measured: 129 KB JS + 371 KB wasm gzip. |
| three.js 0.187, one shader plane | 128.9 KB M | Tree-shaking barely helps. |

One mobile benchmark: Lottie about 17 fps against Rive about 60 fps, but in React Native on a 2014 Sony Xperia Z3
([Callstack](https://callstack.com/blog/lottie-vs-rive-optimizing-mobile-app-animation)). It is not a web test.

**So for AstroApocalypse:** ship Motion mini (3 KB) and rough-notation (4 KB), nothing else. No Rive, Lottie or
three.js: each costs more than the whole animation budget before a single frame is drawn, and none of the three
directions below needs them. If one shader is ever wanted, OGL at 12 KB is the only candidate, loaded after first
interaction and skipped when `navigator.deviceMemory` is 4 or less.

### 4.4 Premium versus cheap

Feels premium (sources: Anthropic's guidance on one orchestrated load with staggered reveals; Canatselis on motion
for the primary button and inputs; Smashing on motion as feedback):
- one choreographed entrance per screen, then stillness;
- springs on things the finger touches; press-down depth on the one primary control;
- stepped, mechanical motion that matches a physical referent (a stamp, a paper feed, a flap);
- shared-element transitions between states of the same object;
- a 15-25 ms vibration on the one decisive action.

Feels cheap (source: the ban list in 1.1; Smashing on blur):
- fade-up on every block; parallax on more than one layer; linear easing; 600 ms on routine actions;
- glows, animated gradient borders, shimmer on CTAs (the current paywall has one);
- `backdrop-filter` and large blurs, which drop frames on weak GPUs;
- scroll hijacking: Lenis-style smoothing fights the native fling **[judgment]**;
- confetti as the only reward.

**So for AstroApocalypse:** animate only `transform` and `opacity`; use `steps()` timing for the print metaphors;
give each direction one signature move (section 5) and remove the rest. Honour `prefers-reduced-motion` by showing
the end state.

---

## 5. Three art directions

Shared constraints for all three: Roman Hinglish copy; Devanagari as subsetted display words; no gods, no human
figures, no auto-transliteration of names; no score, digit or digit count before payment; "For entertainment only"
and the 18+ note set inside the layout; counts on screen come from the database or do not appear.

Contrast ratios below were computed with the WCAG formula for this document.

### Direction A: Jantri Press (rank 1)

**Mood.** A ten-rupee almanac from a railway bookstall that has started roasting people. Official paperwork,
unserious content. Two inks on cheap paper.

**Palette.**

| Role | Hex | Contrast |
|---|---|---|
| Newsprint (page) | `#EFE6D2` | |
| Paper (documents, cards) | `#FBF7EC` | |
| Ink (text, rules) | `#15120E` | 15.0:1 on newsprint |
| Jantri red (bands, stamps, large type) | `#C81D11` | 4.65:1 on newsprint, 5.39:1 on paper |
| Neel blue (rubber-stamp and ballpoint ink, links) | `#1B3FA0` | 7.47:1 on newsprint |
| Haldi (fills only, ink text on top) | `#F2B705` | ink on haldi 10.3:1 |
| Faded ink (secondary text) | `#5E564A` | 5.82:1 on newsprint |

**Type (Fontsource, OFL).** Rozha One for headlines and Devanagari numerals; Anek Latin (variable weight, 45 KB)
for interface and body; Martian Mono (variable weight, 24 KB) for numbers and receipts. Latin total about 87 KB.

**Layout.** An almanac grid: ruled 1px and 2px lines, table cells, no floating cards, no shadows, radius 0-2px.
Dense on purpose. One full-width red band per screen. Left-aligned. Sections are numbered like a printed form.
Stamps sit rotated across the grid lines, at an angle seeded per render between -9 and +7 degrees. Red ink is
offset 1-2 px from black, as in cheap two-colour printing.

**Illustration.** None hand-drawn. A set of small SVG printer's marks: the diamond kundli chart, nine simple planet
seals, a pointing hand, a nimbu-mirchi dingbat, halftone dots, a border kit. A seeded matchbox-label generator
(2.5) gives each pair its own label. The current mascot is retired.

**Motion signature: the thunk.** A rubber stamp lands: scale 1.6 to 1 in 120 ms with a 2 degree settle, ink spreads
through an SVG mask, the phone vibrates for 20 ms. Supporting moves: tear-off calendar leaf (3D rotate from the top
edge, follows the finger), red plate sliding into register on load, receipt feed in `steps()`, date-flip numerals.

**Hero.** No headline-and-button hero. The first viewport is a tear-off wall-calendar leaf for today, showing the
real tithi and nakshatra from the engine and one line of roast about the day. Under it, printed like a government
form, "Form 36-G: Kundli Milan Aavedan" with two name blanks. Fill both, tear the leaf, and the form stamps itself
"RECEIVED" and asks for one birth detail at a time.

**Shareable card: the Kundli Milan Rasid.** A receipt or challan. Red header band, a serial number from the real
scan id, both nicknames huge in Rozha One, two or three "offence" lines taken from computed facts, the pair's
matchbox label. Free version: a box labelled "36 mein se" covered by a blue "SEALED / मुहरबंद" stamp. Paid version:
the score in giant numerals and a verdict stamp. The entertainment line, URL and QR are part of the form.

**Why Indian Gen Z would feel it is theirs.** The almanac hangs in their parents' kitchen (18-20M copies a year for
one brand alone). Kundli matching is the ritual their relatives take seriously; this hands it back as a joke.
Forms, receipts and stamps are a shared experience of Indian bureaucracy. The paper look is the opposite of every
dark, glowing app in their feed, and of AI polish (1.5). The receipt is a share format Wrapped itself now uses.

**Risks.**
- Cream paper plus a serif is the second-wave AI cluster (1.2). Mitigation: density, two-ink overprint, grid rules,
  Devanagari numerals, no terracotta, no elegant thin serif. If it looks like a wellness brand, it has failed.
- Could read as old or "uncle". The copy has to carry the age; test with ten people aged 17-22 before building.
- Parody of official documents: no State Emblem, no real department names, nothing that looks like a real demand
  for money.
- Red also means error and urgency. Use ink and an icon for errors; never red text for validation.
- Light pages at 1 am. Offer a "carbon copy" inverse later (neel on near-black); do not launch with two themes.
- Kalnirnay is Marathi in origin; the generic almanac form is safer than quoting its exact look.

### Direction B: Platform No. 36 (rank 2)

**Mood.** The railway-platform weighing machine that printed your weight and a fortune on a card ticket, and the
yellow station name board. A coin-operated toy.

**Palette.**

| Role | Hex | Contrast |
|---|---|---|
| Board yellow | `#FFD400` | |
| Black | `#0E0E0E` | 13.5:1 on yellow |
| Machine red | `#B81414` | bulb cream on red 6.16:1 |
| Ticket buff | `#E9D9B0` | black on buff 13.8:1 |
| Rail blue | `#1C4E9C` | bulb cream on blue 7.41:1 |
| Bulb cream | `#FFF6D6` | |
| Signal green (go and pay only) | `#27C25A` | 8.23:1 on black |

**Type (Fontsource, OFL).** Teko for boards and headlines (condensed, Latin and Devanagari in one family, 15 KB
Latin); Martian Mono for ticket print and all data; Hind for body copy (16 KB).

**Layout.** One machine fills the viewport: chassis, a window with a spinning disc carrying the diamond chart, a row
of bulbs, a coin slot, a ticket tray, a lever in the thumb zone. Below it, content sits on station boards: yellow,
6px black border, three lines. Everything is flat colour with hard ink highlights; no gradients, so it stays clear
of the "fake 3D" tell.

**Illustration.** The machine itself, drawn once as flat five-colour SVG. No characters.

**Motion signature: the split-flap.** Names and results flip in like a departure board, character by character, in
CSS. Supporting moves: disc spin with a spring settle, bulbs chasing in `steps()`, a coin drop, the ticket feeding
out in jerks and flipping over.

**Hero.** The machine, live. Its departure board reads a computed fact as a train: today's nakshatra as the
"Express", running late by a joke. Two ticket stubs are the inputs: FROM (you), TO (them). Pull the lever and it
prints.

**Shareable card.** The station name board for the pair: "RIYA-AMAN JN." in black on yellow, with the line real
boards carry for height above sea level rewritten as the roast metric. Second format: the buff card ticket with a
red stripe, serial, date, and the score field stamped sealed (free) or printed (paid). The coin slot maps honestly
to payment: one coin, one ticket, price printed on the machine.

**Why Indian Gen Z would feel it is theirs.** Trains are the most pan-Indian shared memory available: not regional,
not religious, not caste-coded. Station boards are multi-script by convention, so Tamil, Telugu or Bangla versions
belong to the concept. Black on yellow is the highest-contrast card of the three and is unmistakable in a feed.

**Risks.**
- I could not verify that 16-26 year olds remember the weighing machines **[unsourced]**. Test recognition before
  committing; the station board works without the machine.
- A drawn machine is the hardest thing here to build well. Done badly, it is exactly the skeuomorphic slop on the
  ban list.
- It says "railway" before it says "astrology". The diamond chart on the disc and the fortune ticket have to carry
  that.
- No Indian Railways logo or livery marks.

### Direction C: Horn OK Kundli (rank 3)

**Mood.** The back of a truck, hand-painted, loud, sincere, with a couplet about your love life.

**Palette.**

| Role | Hex | Contrast |
|---|---|---|
| Truck blue (ground) | `#0A4F8F` | white on blue 8.16:1 |
| Enamel red | `#D81F26` | white on red 4.98:1 |
| Haldi yellow | `#FFC400` | on blue 5.2:1; black on yellow 11.8:1 |
| Parrot green | `#2FA84F` | black on green 6.15:1 |
| Rani pink (ornament only) | `#E6237E` | 4.2-4.4:1, not for text |
| Lamp black | `#111111` | |
| Chuna white | `#FFFDF5` | |

Yellow on red is 3.17:1, so it is for outlined display lettering only.

**Type (Fontsource, OFL).** Yatra One for brush display in both scripts (16 KB Latin); Shrikhand for emphasis words
(16 KB); Baloo Bhai 2 for interface and body (variable, 33 KB).

**Layout.** A symmetrical tailboard: arch at the top for the title, plate in the middle for inputs, bumper at the
bottom for the action. Centred composition is authentic here, since tailboards are symmetrical. Every panel has a
painted border; chains and diamonds divide sections.

**Illustration.** Required, and it must be commissioned from working sign or truck painters, painted, then scanned:
about a dozen motifs such as a parrot pair, a peacock, kajal eyes, nimbu-mirchi, roses, a padlock. No deities, cows,
flags, lotus or religious numerals. No AI-generated art.

**Motion signature: the swing.** The nimbu-mirchi and tassels hang from the top and swing with scroll velocity and
on tap. Supporting moves: brush-wipe reveals on lettering, tail-lights blinking in `steps()`, a horn button that
squashes and vibrates in a short pattern.

**Hero.** The tailboard fills the screen with a painted line riffing on a real truck slogan. Two number plates are
the name fields, with a registration that hides a 36. The action is the three words HORN, CHECK, PLEASE.

**Shareable card.** The tailboard with the pair's names on plates and the roast as a two-line rhyming couplet (2.3).
Free: a painted padlock over the score panel. Paid: the number, sign-painted.

**Why Indian Gen Z would feel it is theirs.** The couplet is the native roast format. Desi kitsch and maximalism
are documented as current (2.1). It is the most joyful of the three.

**Risks.**
- The most cliché-prone direction; truck art has been on souvenirs for fifteen years **[judgment]**.
- Without a human painter it will look like clip art or AI, which defeats the purpose. It has a real cost and lead
  time.
- Heaviest assets and lowest legibility on small, cheap screens.
- Real trucks carry caste, community and religious slogans and lines addressed at women; every borrowed phrase needs
  screening.
- Reads North Indian and highway-male.

### Ranking

| Criterion | A: Jantri Press | B: Platform No. 36 | C: Horn OK Kundli |
|---|---|---|---|
| Unlike AI output | High | High | High only with a human painter |
| Says "Indian astrology" unprompted | Yes (it is an almanac) | Needs help | Needs help |
| Buildable in code without an illustrator | Yes | Partly (one drawn machine) | No |
| Cost on a US$120 phone | Lowest (type, lines, SVG) | Low-medium | Highest |
| Share card strength | Receipt with both names | Station board, best contrast | Couplet, most charming |
| Works across India | Good | Best | Weakest |
| Main failure mode | Reads as old or as "cream serif" | Machine drawn badly | Cliché |

**1. Jantri Press. 2. Platform No. 36. 3. Horn OK Kundli.**

A wins because it is the only one whose reference object is itself Indian astrology, it needs no illustrator, and
its whole vocabulary (rules, type, stamps) is cheap to render and hard for a generator to arrive at unprompted.
Two pieces from the others are worth carrying into A: the split-flap for name entry from B, and the two-line
couplet as the roast format from C. Prototype B's station-board card as an alternate share format and test both.

---

## 6. Top 10 recommendations, ranked

1. **Adopt Direction A (Jantri Press) and replace every token value.** The current stack is two Anthropic-suggested
   fonts on a trend palette (1.3); that is why it reads as AI.
2. **Make the first viewport a tear-off calendar leaf showing today's real panchang**, with the two name blanks
   beneath. No headline hero, no pill, no feature grid (1.1, 3.4).
3. **Rebuild the share card as the Kundli Milan Rasid** to the seven-point spec in 3.7, in 9:16, 4:5 and 1:1, with
   both names largest and a sealed stamp on the free version.
4. **Write the roast as a two-line couplet** (2.3) and say plainly on the result that the jokes are machine-written
   from real chart maths (1.4).
5. **Ban AI-generated imagery and put the tell list into CI lint** (1.1): radius cap, no gradients on text or
   buttons, no `backdrop-filter`, no emoji in JSX, no soft shadows.
6. **Fonts: Rozha One, Anek Latin, Martian Mono; Devanagari subsetted to a fixed word list**, under 100 KB total.
   Never ship variable Anek Devanagari (258-726 KB). Never transliterate user names (3.3).
7. **Motion budget of 15 KB: Motion mini plus rough-notation, CSS scroll-driven animations and view transitions.**
   No Rive, Lottie, three.js or GSAP (4.3).
8. **One signature motion, the stamp thunk with a 20 ms vibration**, and remove the CTA shimmer, confetti and any
   fade-up-on-scroll (4.4).
9. **Signal astrology with the diamond kundli chart, the almanac grid and the number 36**; remove stars, purple and
   the mascot (3.1, 3.5).
10. **Before building, show static mock-ups of A's hero and card, and B's station-board card, to ten people aged
    17-22**, and test one stamp animation on a US$120-150 Android phone. The Gen Z reactions cited here are North
    American (1.4), so local reaction is the real evidence.

---

## 7. What was not covered or not verified

- **Not researched (search budget ran out):** Blinkit, Zomato, Boat, Bewakoof, The Souled Store, Nykaa's Gen Z
  lines, Rare Rabbit, Snitch; Arc; The Pattern's visual design; Awwwards Site of the Year 2025/2026; Indian zine
  culture; desi Y2K specifically.
- **No Indian data found** on reactions to AI-looking design, on colour meaning beyond one opinion column, or on
  whether characters increase sharing.
- **From my own knowledge, not sourced in this session:** saffron's political and religious coding; grahas as
  worshipped deities; the Wansink retractions; `navigator.vibrate` support by browser; Instagram story safe zones;
  the `next/og` renderer's handling of Devanagari; Gen Z familiarity with platform weighing machines; regional
  almanac brands; the State Emblem restriction on parody documents.
- **Could not be read:** Alex Russell's original 2026 performance article (blocked); Spotify's own 2025 Wrapped
  design post (error).
- **Vendor or interested sources:** Rival Technologies (press release), Astroyogi (own user data), Motion's
  comparison with GSAP, 925 Studios (an agency selling de-slop work), Landor strategists on maximalism.
- **Font and library sizes** are my measurements from npm packages on 14 Dec 2026 and will drift with versions.
