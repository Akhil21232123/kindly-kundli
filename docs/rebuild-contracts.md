# Rebuild contracts (Dec 10) — every agent reads this first

Specs: `docs/prd/00-executive-audit.pdf`, `01-mobile-prd.pdf`, `02-desktop-prd.pdf`, `03-design-system-prd.pdf` (source of truth).
Owner decisions: ₹29 Single · ₹49 Match · ₹69 Squad (≤3) · 24-hour refund ON · sign-in after payment = Google + email OTP (phone later) · mascot "Chill Shani" · domain astroapocalypse.com.

## Fixed foundations (do not fork)
- Tokens: `apps/web/src/styles/tokens.css` (PRD 03 §1.4/§3.1/§4.1). No raw hex in components.
- Prices: `apps/web/src/lib/pricing.ts` (`TIERS`, `tierPrice`, `MENU`, `REFUND_POLICY_ENABLED`, `MOST_PICKED_VERIFIED`). No ₹ literal anywhere else.
- Analytics: `apps/web/src/lib/analytics.ts` `track(event, props, checkId?)` with PRD 01 §1.4 event names.
- Engine: `POST /v2/match`, `/v2/chart` on the astro service (see `docs/engine-v2.md`). Findings = the only facts the writer may use.

## Design-system components (agent D) — `apps/web/src/components/ds/`
`Button` {variant: "primary"|"secondary"|"tertiary"|"pay", size?: "L"|"M"|"S", loading?, iconRight?, href?} · `Field` (label, helper, error, valid tick) · `TextInput` · `DateSegments` {value:"YYYY-MM-DD"|"", onChange, mode:"self"|"other"} · `TimeInput` {value:"HH:MM"|null (24h), onChange} collapsed "Add birth time" · `CityCombobox` {value:{id,label}|null, onChange} (client-side `/cities.json`, ids = engine place_id) · `Chips`/`Segmented` · `Toggle` · `Checkbox` row · `Card` · `BottomSheet` · `Modal` · `Toast` (`useToast`) · `Accordion` · `Tooltip` · `Odometer` {value} · `Skeleton` · `Icon` {name} (24 icons, PRD 03 §3.4) · `Mascot` {pose: 1–12 | name, size, gazeAt?: RefObject<HTMLElement>, animated?} · `SiteHeader` (mobile bottom-sheet menu / desktop inline nav from `MENU`; header CTA slot via `useHeaderCta()`) · `SiteFooter` · `StickyBar` {visible, label, onClick, loading, disabled} (visualViewport keyboard-aware) · `ShareCard` {names, signs, score:{text}, line, variant:"canvas"|"paper"}.
Route `/styleguide` renders every component in every state.

## Backend (agent C)
- `POST /api/check` {relationship:"partner"|"crush"|"ex"|"bestie"|"cofounder"|"roommate", a:{nick,dob:"YYYY-MM-DD",time:"HH:MM"|null,place_id}, b:{…}, hide_names, consent:true, ref?} → 200 {id} | 400 {error, field?} | 429. p50 ≤ 900ms.
- `GET /api/check/[id]` → FreeResult `{id, relationship, hideNames, people:[{key:"a"|"b", label, sun, moonRashi, nakshatra, lagna|null, timeKnown}], score:{firstDigit:string, digits:number}, roasts:[{key, text, chips:string[]}], teasers:[{id,title}], timeUnknown:boolean, unlocked:null|"single"|"match"|"squad", ai:boolean}`. Never includes the exact score unless unlocked.
- `GET /api/check/[id]/report` → 402 if not unlocked; else Report `{tier, score:{value:number(0-100), guna:number, gunaMax:36, kootas:[{id,title,score,max,line}]}, sections:[{id,title,paragraphs:[{text, chips:string[], cites:string[]}]}], verdict, tips:string[], redFlags:[{text,chips}], story:[{kind,title,body}], squad?:{inviteUrl}}`. Single tier → only person A's own-chart sections. Cached; generated once.
- `POST /api/checkout` {checkId, tier} → {orderId, amount, keyId, mock, prefill?} (one order per (check,tier), reused) · `GET /api/checkout/status?orderId=` → {status:"created"|"paid"|"failed"} · `POST /api/checkout/verify` (existing).
- Auth (Supabase, env `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`): `lib/auth-client.ts` → `authAvailable()`, `signInWithGoogle(returnTo)`, `sendEmailOtp(email)`, `verifyEmailOtp(email, code)`, `getUser()`, `signOut()`; `POST /api/me/claim` attaches this device's anon checks to the account. If env missing, `authAvailable()` is false and UI hides sign-in.
- `GET /api/me/checks` → list for My checks. `GET /api/stats/week` → {freeResults7d} (UI hides counter < 1000).

## Pages (wave 2)
- Agent A: home `/` (PRD 01 S0–S7 mobile, PRD 02 D0–D10 desktop), excluding the check container internals (renders `<CheckFlow/>` from agent B).
- Agent B: `<CheckFlow/>` (states A–E), sticky-bar state machine, `/check/[id]` result + paywall + checkout state machine + report + share + save sheet; `/me`.
