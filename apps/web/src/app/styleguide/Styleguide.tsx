"use client";
/** /styleguide — every DS component in every state, icons, mascot poses, type scale, tokens, contrast. */
import { useRef, useState, type ReactNode } from "react";
import {
  Accordion, BottomSheet, Button, Card, Checkbox, Chip, Chips, CityCombobox, CORE_ICONS, DateSegments, Icon, ICON_NAMES,
  Mascot, MascotMark, Modal, Odometer, POSE_IDS, POSE_LABEL, Segmented, ShareCard, Skeleton, SkeletonText, StickyBar,
  TextInput, TimeInput, Toggle, Tooltip, toast, useHeaderCta, type City, type IconName, type MascotHandle, type PoseId,
} from "@/components/ds";
import { TIERS, tierPrice, type TierId } from "@/lib/pricing";

// ---------- token data (hex shown as documentation; swatches paint with the CSS variables) ----------
type Sw = { name: string; v: string; hex: string; role: string };
const SURFACES: Sw[] = [
  { name: "cosmos-950", v: "--cosmos-950", hex: "#0E0B26", role: "Page edges, footer" },
  { name: "bg-canvas", v: "--bg-canvas", hex: "#18143D", role: "Page canvas" },
  { name: "surface-1", v: "--surface-1", hex: "#221D52", role: "Bands, low cards" },
  { name: "surface-2", v: "--surface-2", hex: "#2C266A", role: "Elevated cards" },
  { name: "surface-3", v: "--surface-3", hex: "#3A3380", role: "Inputs, chips" },
  { name: "bg-paper", v: "--bg-paper", hex: "#FFF7EC", role: "Share cards, exports" },
];
const TEXT: Sw[] = [
  { name: "text-primary", v: "--text-primary", hex: "#FFF7EC", role: "Headlines, body" },
  { name: "text-secondary", v: "--text-secondary", hex: "#CFC8E8", role: "Subheads" },
  { name: "text-muted", v: "--text-muted", hex: "#9A92C4", role: "Microcopy" },
  { name: "text-disabled", v: "--text-disabled", hex: "#6B6496", role: "Disabled (exempt)" },
];
const BRAND: Sw[] = [
  { name: "gold-400", v: "--gold-400", hex: "#FFD166", role: "Brand, highlighted word" },
  { name: "coral-500", v: "--coral-500", hex: "#FF5F6D", role: "CTA gradient end" },
  { name: "saffron-500", v: "--saffron-500", hex: "#FF9F43", role: "Chai, small accents" },
  { name: "nebula-500", v: "--nebula-500", hex: "#8B7CFF", role: "Koota bars, charts" },
  { name: "nebula-400", v: "--nebula-400", hex: "#A99BFF", role: "Data labels, links" },
];
const TRUST: Sw[] = [
  { name: "trust-900", v: "--trust-900", hex: "#0F2E3A", role: "Payment surface" },
  { name: "trust-500", v: "--trust-500", hex: "#2EC4B6", role: "Selected tier, Razorpay" },
  { name: "trust-300", v: "--trust-300", hex: "#7AE7C7", role: "Trust text, ticks" },
];
const STATUS: Sw[] = [
  { name: "success-500", v: "--success-500", hex: "#34D399", role: "Valid field, paid" },
  { name: "warning-500", v: "--warning-500", hex: "#FBBF24", role: "Time unknown" },
  { name: "error-400", v: "--error-400", hex: "#FB7185", role: "Errors" },
  { name: "info-400", v: "--info-400", hex: "#60A5FA", role: "Neutral notices" },
];
const MASCOT: Sw[] = [
  { name: "mascot-body", v: "--mascot-body", hex: "#FFA848", role: "Planet body" },
  { name: "mascot-band", v: "--mascot-band", hex: "#F07848", role: "Bands" },
  { name: "mascot-shadow", v: "--mascot-shadow", hex: "#C04848", role: "Shade, kulhad, tilak" },
  { name: "mascot-halo", v: "--mascot-halo", hex: "#F5DC94", role: "Ring / halo" },
  { name: "mascot-cheek", v: "--mascot-cheek", hex: "#FF8A7A", role: "Blush" },
  { name: "mascot-outline", v: "--mascot-outline", hex: "#3A1028", role: "Line art" },
];

function lum(hex: string) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const CANVAS = "#18143D";

function Swatches({ title, list }: { title: string; list: Sw[] }) {
  return (
    <div>
      <p className="sg-label">{title}</p>
      <div className="sg-grid">
        {list.map((s) => (
          <div key={s.name} className="sg-swatch">
            <div className="sg-swatch__chip" style={{ background: `var(${s.v})` }} />
            <div className="sg-swatch__meta">
              <b>{s.name}</b>
              <code>{s.hex}</code> · {s.role}
              <br /><code>{ratio(s.hex, CANVAS).toFixed(2)} : 1 on canvas</code>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const TYPE: { cls: string; name: string; spec: string; sample: string }[] = [
  { cls: "t-display-xl", name: "display-xl (H1)", spec: "32/36/40 mobile · 52→56→64 desktop · 800 · −0.02em", sample: "Kindly check your kundli before you text back." },
  { cls: "t-h2", name: "h2", spec: "28 · 44 · 1.1 · 800", sample: "The maths is real. The jokes are ours." },
  { cls: "t-h3", name: "h3", spec: "22 · 28 · 1.2 · 700", sample: "Your score starts with a 7" },
  { cls: "t-h4", name: "h4", spec: "18 · 22 · 1.3 · 700 · DM Sans", sample: "Who are we checking?" },
  { cls: "t-kicker", name: "kicker", spec: "12 · 13 · 700 · 0.12/0.14em · caps", sample: "Real astrology logic. Unreal fun." },
  { cls: "t-body-l", name: "body-l", spec: "16 · 19 · 1.5/1.55 · 400", sample: "Swiss Ephemeris maths, the classical 36-point Guna Milan, and a roast your group chat will screenshot." },
  { cls: "t-body", name: "body", spec: "16 · 17 · 1.55 · 400", sample: "Moon-based Guna Milan works without a birth time." },
  { cls: "t-body-strong", name: "body-strong", spec: "16 · 17 · 600", sample: "Exact score, all 8 kootas, fights and red flags." },
  { cls: "t-micro", name: "micro", spec: "13 · 1.45 · 500 · 0.01em", sample: "No login · No card · Result in 30 sec" },
  { cls: "t-legal", name: "legal", spec: "12 · 1.5 · 400", sample: "For entertainment only. Not advice on health, money, relationships or marriage." },
  { cls: "t-button-l", name: "button-l", spec: "20 · 800 · 0.005em", sample: "Check our match — free" },
  { cls: "t-button-m", name: "button-m", spec: "16 · 700 · 0.01em", sample: "Roast them again" },
  { cls: "t-nav", name: "nav", spec: "14 · 15 · 600", sample: "Kalesh Decoder" },
  { cls: "t-score-xl", name: "score-xl", spec: "72 · 96 · mono 700 · −0.04em", sample: "72/100" },
  { cls: "t-price-l", name: "price-l", spec: "32 · 56 · mono 700", sample: tierPrice("match") },
  { cls: "t-data", name: "data", spec: "14 · 15 · mono 500", sample: "14°22′ Scorpio · 24.5 / 36 gunas" },
];

const REL = [
  { value: "partner", label: "Partner", icon: "partner" as IconName },
  { value: "crush", label: "Crush", icon: "crush" as IconName },
  { value: "ex", label: "Ex", icon: "ex" as IconName },
] as const;
type Rel = (typeof REL)[number]["value"] | "bestie" | "cofounder" | "roommate";

function Sec({ id, title, lede, children }: { id: string; title: string; lede?: string; children: ReactNode }) {
  return (
    <section id={id} className="sg-sec" aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`} className="t-h2">{title}</h2>
      {lede && <p className="sg-lede">{lede}</p>}
      {children}
    </section>
  );
}

export default function Styleguide() {
  const ctaRef = useRef<HTMLButtonElement>(null);
  const mascot = useRef<MascotHandle>(null);
  const [pose, setPose] = useState<PoseId>(1);
  const [typing, setTyping] = useState(false);
  const [name, setName] = useState("");
  const [dobSelf, setDobSelf] = useState("");
  const [dobOther, setDobOther] = useState("");
  const [time, setTime] = useState<string | null>(null);
  const [time2, setTime2] = useState<string | null>("19:45");
  const [city, setCity] = useState<City | null>(null);
  const [rel, setRel] = useState<Rel>("partner");
  const [more, setMore] = useState(false);
  const [hide, setHide] = useState(false);
  const [consent, setConsent] = useState(false);
  const [consentErr, setConsentErr] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [modal, setModal] = useState(false);
  const [people, setPeople] = useState<"1" | "2" | "3">("2");
  const [sticky, setSticky] = useState(false);
  const [stickyStep, setStickyStep] = useState(0);
  const [stickyLoading, setStickyLoading] = useState(false);
  const [headerOn, setHeaderOn] = useState(true);
  useHeaderCta(headerOn ? { label: "Check our match — free", onClick: () => ctaRef.current?.focus() } : null);

  const tier: TierId = people === "1" ? "single" : people === "2" ? "match" : "squad";
  const STICKY = ["Check our match — free", "Next — about them →", "Reveal our score →", "See my full score →", `Unlock for ${tierPrice("match")} →`];

  return (
    <main className="sg" id="top">
      <p className="t-kicker">Design system · PRD 03</p>
      <h1 className="t-display-xl" style={{ margin: "8px 0 12px" }}>Astro<span className="t-gold">Apocalypse</span> styleguide</h1>
      <p className="t-body-l" style={{ color: "var(--text-secondary)", maxWidth: "60ch", margin: 0 }}>
        Every component, every state. Tokens from <code>styles/tokens.css</code>, prices from <code>lib/pricing.ts</code>. Only one gradient button per viewport in real pages; this page breaks that rule on purpose to show states.
      </p>

      {/* ---------------- Mascot ---------------- */}
      <Sec id="mascot" title="Chill Shani" lede="Layered SVG + tiny runtime (PRD 03 §5). Only the first instance animates: it follows your cursor (or finger / tilt), returns to the CTA after 3s, blinks, breathes, sips and watches meteors. Static SVG first, live after idle.">
        <div className="sg-stage">
          <div style={{ display: "grid", placeItems: "center" }}>
            <Mascot ref={mascot} pose={pose} size={320} gazeAt={ctaRef} isTyping={typing} className="sg-hero-mascot" />
          </div>
          <div className="sg-col">
            <div>
              <p className="sg-label">Pose</p>
              <Segmented<string> label="Mascot pose" value={String(pose)} onChange={(v) => setPose(Number(v) as PoseId)}
                options={POSE_IDS.slice(0, 6).map((p) => ({ value: String(p), label: String(p) }))} />
              <div style={{ height: 8 }} />
              <Segmented<string> label="Mascot pose 7 to 12" value={String(pose)} onChange={(v) => setPose(Number(v) as PoseId)}
                options={POSE_IDS.slice(6).map((p) => ({ value: String(p), label: String(p) }))} />
              <p className="t-micro" style={{ color: "var(--text-muted)", marginTop: 8 }}>{POSE_LABEL[pose]}</p>
            </div>
            <Toggle checked={typing} onChange={setTyping} label="isTyping (switches to pose 2, listening)" />
            <div className="sg-row">
              <Button ref={ctaRef} size="M" onClick={() => mascot.current?.celebrate()}>Celebrate</Button>
              <span className="t-micro" style={{ color: "var(--text-muted)" }}>The mascot&apos;s idle gaze targets this button.</span>
            </div>
          </div>
        </div>
        <div style={{ height: 24 }} />
        <p className="sg-label">All 12 poses (static SVG fallbacks, public/mascot/pose-01…12.svg)</p>
        <div className="sg-grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))" }}>
          {POSE_IDS.map((p) => (
            <figure key={p} className="sg-pose" style={{ margin: 0 }}>
              <Mascot pose={p} size={128} animated={false} />
              <b>{p}. {["Hero", "Listening", "Reading", "Free reveal", "Confident", "Guardian", "Pending", "Success", "Error", "Wait", "Asleep", "404"][p - 1]}</b>
              <span>{POSE_LABEL[p]}</span>
            </figure>
          ))}
        </div>
        <div style={{ height: 24 }} />
        <p className="sg-label">Sizes: hero 176 · result 120 · helper 72 · inline 48 · header mark 32 / 28</p>
        <div className="sg-row" style={{ alignItems: "flex-end" }}>
          <Mascot pose={1} size={176} animated={false} />
          <Mascot pose={4} size={120} animated={false} />
          <Mascot pose={5} size={72} animated={false} />
          <Mascot pose={2} size={48} animated={false} />
          <MascotMark size={32} />
          <MascotMark size={28} />
        </div>
      </Sec>

      {/* ---------------- Buttons ---------------- */}
      <Sec id="buttons" title="Buttons" lede="Primary L 60 · M 52/56 · S 40 · Pay 60 with leading padlock · Secondary 48 · Tertiary 48px hit area. Arrow sits right, security glyphs left.">
        <div className="sg-col">
          {(["default", "hover", "pressed", "focus", "loading", "disabled"] as const).map((st) => (
            <div key={st}>
              <p className="sg-label">{st}</p>
              <div className="sg-row">
                {(["L", "M", "S"] as const).map((sz) => (
                  <Button key={sz} size={sz} loading={st === "loading"} disabled={st === "disabled"}
                    className={st === "hover" ? "sg-hover" : st === "pressed" ? "sg-active" : st === "focus" ? "sg-focus" : undefined}>
                    {sz === "S" ? "Check free" : "Check our match — free"}
                  </Button>
                ))}
                <Button variant="pay" loading={st === "loading"} disabled={st === "disabled"}
                  className={st === "hover" ? "sg-hover" : st === "pressed" ? "sg-active" : st === "focus" ? "sg-focus" : undefined}>
                  {`Unlock for ${tierPrice("match")} with UPI`}
                </Button>
                <Button variant="secondary" iconRight="refresh" loading={st === "loading"} disabled={st === "disabled"}
                  className={st === "hover" ? "sg-hover" : st === "pressed" ? "sg-active" : st === "focus" ? "sg-focus" : undefined}>
                  Roast them again
                </Button>
                <Button variant="tertiary" iconLeft="clock" disabled={st === "disabled"}
                  className={st === "hover" || st === "pressed" ? "sg-hover" : st === "focus" ? "sg-focus" : undefined}>
                  Add birth time
                </Button>
              </div>
            </div>
          ))}
          <div>
            <p className="sg-label">Soft-disabled (aria-disabled: looks disabled, still points at the problem)</p>
            <Button aria-disabled className="is-soft-disabled" onClick={() => toast("Fill in your birth city first.", { tone: "error" })}>Next — about them</Button>
          </div>
        </div>
      </Sec>

      {/* ---------------- Form controls ---------------- */}
      <Sec id="forms" title="Form controls" lede="Inputs 52 mobile / 48 desktop, radius 12. Validate on blur and segment completion; after an error, on each keystroke. Valid tick draws on; errors carry an icon and text.">
        <div className="sg-grid sg-grid--wide">
          <div className="sg-col sg-form">
            <div>
              <p className="sg-label">Relationship chips + More</p>
              <Chips<Rel> label="Who are we checking?" value={rel} onChange={setRel}
                options={[...REL]}
                after={<Chip trailingIcon="chevron" aria-haspopup="dialog" onClick={() => setMore(true)}>More</Chip>} />
            </div>
            <TextInput label="Your name or nickname" placeholder="e.g. Riya" value={name} onChange={(e) => setName(e.target.value)}
              autoComplete="nickname" autoCapitalize="words" enterKeyHint="next" maxLength={24} valid={name.trim().length > 0} />
            <DateSegments mode="self" label="Your date of birth" value={dobSelf} onChange={setDobSelf} />
            <TimeInput value={time} onChange={setTime} />
            <CityCombobox value={city} onChange={setCity} />
          </div>
          <div className="sg-col sg-form">
            <p className="sg-label">States</p>
            <TextInput label="Default" placeholder="e.g. Arjun" defaultValue="" />
            <div className="sg-focus"><TextInput label="Focus" defaultValue="Arj" /></div>
            <TextInput label="Valid" defaultValue="Arjun" valid />
            <TextInput label="Error" defaultValue="" error="Add a name or nickname (1–24 characters)." />
            <TextInput label="Disabled" defaultValue="Arjun" disabled />
            <DateSegments mode="other" label="Their date of birth (mode other: autocomplete off)" value={dobOther} onChange={setDobOther} name="partner" />
            <DateSegments mode="self" label="Error example" value="" onChange={() => {}} error="That date doesn't exist — check the month." />
            <TimeInput value={time2} onChange={setTime2} label="Birth time (expanded)" />
            <CityCombobox value={null} onChange={() => {}} label="City (error)" error="Pick a city from the list so we get the coordinates right." />
          </div>
          <div className="sg-col sg-form">
            <p className="sg-label">Segmented · Toggle · Checkbox</p>
            <Segmented<"AM" | "PM"> label="AM or PM" value="PM" onChange={() => {}} options={[{ value: "AM", label: "AM" }, { value: "PM", label: "PM" }]} />
            <Segmented<"1" | "2" | "3"> size="lg" label="How many people?" value={people} onChange={setPeople}
              options={[{ value: "1", label: "1 person" }, { value: "2", label: "2 people" }, { value: "3", label: "3 people" }]} />
            <Toggle checked={hide} onChange={setHide} label="Hide names on share cards" />
            <Toggle checked={!hide} onChange={(v) => setHide(!v)} label="With a description" description="Cards read “Person A × Person B” everywhere public." />
            <Checkbox checked={consent} onChange={(v) => { setConsent(v); if (v) setConsentErr(false); }} error={consentErr ? "Tick this to continue" : undefined}>
              I&apos;m 18+ and okay using their birth details for a just-for-fun check. Auto-deleted in 30 days. <a href="/privacy" onClick={(e) => { e.preventDefault(); setSheet(true); }}>Privacy</a>
            </Checkbox>
            <Button variant="secondary" onClick={() => setConsentErr(!consent)}>Validate consent</Button>
          </div>
        </div>
      </Sec>

      {/* ---------------- Surfaces ---------------- */}
      <Sec id="surfaces" title="Cards, skeleton, odometer" lede="Cards: surface-2, radius 16/24, padding 20/32, elev-2, 1px border-subtle. Trust tone only in payment zones.">
        <div className="sg-grid sg-grid--wide">
          <Card>
            <p className="t-kicker">Card · default</p>
            <h3 className="t-h3" style={{ margin: "8px 0" }}>Check your match</h3>
            <p className="t-body" style={{ color: "var(--text-secondary)", margin: 0 }}>Step 1 of 2 — You</p>
          </Card>
          <Card tone="trust">
            <p className="t-kicker" style={{ color: "var(--trust-300)" }}>Card · trust</p>
            <div style={{ display: "flex", alignItems: "baseline", gap: 12, margin: "8px 0" }}>
              <Odometer value={tierPrice(tier)} className="t-price-l" />
              <span className="t-body-strong">{TIERS[tier].name}</span>
            </div>
            <p className="t-micro" style={{ color: "var(--trust-300)", margin: 0, display: "flex", gap: 8, alignItems: "center" }}>
              <Icon name="lock" size={16} /> One-time · No auto-renew
            </p>
            <p className="t-micro" style={{ color: "var(--text-secondary)", margin: "8px 0 0" }}>Change people above: the price rolls (300ms).</p>
          </Card>
          <Card tone="low">
            <p className="t-kicker">Skeleton · 1.2s shimmer</p>
            <div style={{ display: "flex", gap: 16, marginTop: 12 }}>
              <Skeleton width={72} height={72} radius={36} />
              <div style={{ flex: 1 }}><SkeletonText lines={3} /></div>
            </div>
            <Skeleton height={60} radius={999} style={{ marginTop: 16 }} />
          </Card>
          <Card>
            <p className="t-kicker">Odometer · score</p>
            <Odometer value={people === "1" ? 31 : people === "2" ? 72 : 88} className="t-score-xl" />
            <span className="t-data" style={{ color: "var(--text-muted)" }}> /100</span>
          </Card>
        </div>
      </Sec>

      {/* ---------------- Overlays ---------------- */}
      <Sec id="overlays" title="Overlays, toast, tooltip, accordion" lede="Sheets and modals trap focus, close on Esc / scrim / swipe-down, return focus, and hide the sticky bar.">
        <div className="sg-row">
          <Button variant="secondary" onClick={() => setSheet(true)}>Open bottom sheet</Button>
          <Button variant="secondary" onClick={() => setModal(true)}>Open modal (exit intent)</Button>
          <Button variant="secondary" onClick={() => toast("No worries — your result is saved.")}>Toast</Button>
          <Button variant="secondary" onClick={() => toast("Payment didn't go through. You weren't charged.", { tone: "error", action: { label: "Try again", onClick: () => {} } })}>Error toast</Button>
          <Tooltip content={tierPrice("single")}><a href="#overlays" className="ds-navlink">Rashi Roast (hover 400ms)</a></Tooltip>
        </div>
        <div style={{ maxWidth: 640, marginTop: 24 }}>
          <Accordion defaultOpen="real" items={[
            { id: "real", title: "Is this real astrology?", content: "Yes. Planet positions come from the Swiss Ephemeris, sidereal with the Lahiri ayanamsa, and the 36-point Guna Milan is scored the classical way. The jokes are ours." },
            { id: "time", title: "What if I don't know the birth time?", content: "Skip it. We use moon-based Guna Milan and show how much the score could shift (usually ±2)." },
            { id: "price", title: `What do I get for ${tierPrice("single")} / ${tierPrice("match")} / ${tierPrice("squad")}?`, content: `${TIERS.single.name}: ${TIERS.single.blurb}. ${TIERS.match.name}: ${TIERS.match.blurb}. ${TIERS.squad.name}: ${TIERS.squad.blurb}.` },
            { id: "data", title: "What happens to the birth details?", content: "They're used only to compute your chart and auto-delete in 30 days. Never sold." },
          ]} />
        </div>
      </Sec>

      {/* ---------------- Share card ---------------- */}
      <Sec id="share" title="Share card" lede="300 × 400 mobile / 280 × 380 desktop. Locked digit = blurred slot-machine glyph cycling every 90ms.">
        <div className="sg-row" style={{ gap: 32, alignItems: "flex-start" }}>
          <ShareCard names={["Riya", "Arjun"]} signs={["Leo sun", "Scorpio moon"]} score={{ text: "7?/100", label: "First digit free" }} kicker="Partner" tilt={-3}
            line="Two fire signs, one shared phone charger. Somebody is going to lose this argument." reveal />
          <ShareCard names={["Riya", "Arjun"]} signs="Leo × Scorpio" score={{ text: "72/100" }} kicker="Full match"
            line="Guna Milan says 26 / 36. Your group chat says ‘finally’." />
          <ShareCard variant="paper" names={["Person A", "Person B"]} signs="Taurus × Aquarius" score={{ text: "31/100" }} kicker="Ex"
            line="The stars have reviewed this situationship and filed it under ‘lessons’." />
        </div>
      </Sec>

      {/* ---------------- Sticky bar + header CTA ---------------- */}
      <Sec id="sticky" title="Sticky action bar + header CTA" lede="Mobile bar: 64px + safe area, label cross-fades (160ms), keyboard-aware, hidden while a sheet is open or the footer is ≥30% visible. Desktop: header CTA slot via useHeaderCta().">
        <div className="sg-row">
          <Toggle checked={sticky} onChange={setSticky} label="Show sticky bar (mobile widths)" />
          <Button variant="secondary" onClick={() => setStickyStep((s) => (s + 1) % STICKY.length)}>Next label</Button>
          <Button variant="secondary" onClick={() => { setStickyLoading(true); window.setTimeout(() => setStickyLoading(false), 1800); }}>Loading</Button>
          <Toggle checked={headerOn} onChange={setHeaderOn} label="Header CTA (desktop)" />
        </div>
      </Sec>

      {/* ---------------- Icons ---------------- */}
      <Sec id="icons" title="Icons" lede="Custom line set: 24px grid, 1.75 stroke, round caps and joins, currentColor. The 24 required, then extras.">
        <div className="sg-grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(104px, 1fr))" }}>
          {CORE_ICONS.map((n) => <div key={n} className="sg-icon"><Icon name={n} size={28} /><span>{n}</span></div>)}
        </div>
        <div style={{ height: 16 }} />
        <div className="sg-grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(104px, 1fr))" }}>
          {ICON_NAMES.filter((n) => !CORE_ICONS.includes(n)).map((n) => <div key={n} className="sg-icon"><Icon name={n} size={28} /><span>{n}</span></div>)}
        </div>
        <div className="sg-row" style={{ marginTop: 16, color: "var(--gold-400)" }}>
          {CORE_ICONS.slice(0, 12).map((n) => <Icon key={n} name={n} size={18} />)}
          <span className="t-micro" style={{ color: "var(--text-muted)" }}>18px, gold</span>
        </div>
      </Sec>

      {/* ---------------- Type ---------------- */}
      <Sec id="type" title="Type scale" lede="Bricolage Grotesque for display, DM Sans for UI, JetBrains Mono for every number the maths produces. Resize the window: values switch at 1024 / 1280 / 1440.">
        {TYPE.map((t) => (
          <div key={t.cls} className="sg-type">
            <div><b className="t-body-strong">{t.name}</b><div className="sg-type__spec">.{t.cls} · {t.spec}</div></div>
            <div className={t.cls} style={t.cls === "t-kicker" ? undefined : { color: "var(--text-primary)" }}>{t.sample}</div>
          </div>
        ))}
      </Sec>

      {/* ---------------- Tokens ---------------- */}
      <Sec id="tokens" title="Tokens" lede="Colour, spacing, radius, elevation and motion tokens (styles/tokens.css). Tailwind names: bg-canvas, bg-surface-2, text-muted, border-subtle, rounded-lg, shadow-elev-3, ease-sheet …">
        <div className="sg-col" style={{ gap: 24 }}>
          <Swatches title="Surfaces" list={SURFACES} />
          <Swatches title="Text" list={TEXT} />
          <Swatches title="Brand" list={BRAND} />
          <Swatches title="Trust / payment zone" list={TRUST} />
          <Swatches title="Status" list={STATUS} />
          <Swatches title="Mascot" list={MASCOT} />
          <div>
            <p className="sg-label">CTA gradient (one per viewport)</p>
            <div className="sg-row">
              {["--cta-fill", "--cta-fill-hover", "--cta-fill-active"].map((v) => (
                <div key={v} className="sg-swatch" style={{ width: 200 }}><div className="sg-swatch__chip" style={{ background: `var(${v})` }} /><div className="sg-swatch__meta"><b>{v.slice(2)}</b></div></div>
              ))}
            </div>
          </div>
          <div className="sg-grid sg-grid--wide">
            <div>
              <p className="sg-label">Spacing (4pt)</p>
              {[4, 8, 12, 16, 20, 24, 32, 48, 64, 96, 128].map((s) => <div key={s} className="sg-space"><i style={{ width: s }} />{s}</div>)}
            </div>
            <div>
              <p className="sg-label">Radius</p>
              <div className="sg-row">
                {[["xs", 8], ["sm", 12], ["md", 16], ["lg", 24], ["xl", 32], ["pill", 999]].map(([n, r]) => (
                  <div key={n} style={{ textAlign: "center" }}>
                    <div style={{ width: 56, height: 56, background: "var(--surface-3)", borderRadius: `var(--radius-${n})` }} />
                    <span className="t-legal" style={{ color: "var(--text-muted)" }}>{n} {r}</span>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <p className="sg-label">Elevation</p>
              <div className="sg-grid" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
                {["elev-1", "elev-2", "elev-3", "elev-4", "elev-cta", "glow-trust"].map((e) => <div key={e} className="sg-elev" style={{ boxShadow: `var(--${e})` }}>{e}</div>)}
              </div>
            </div>
          </div>
          <table className="sg-table">
            <thead><tr><th>Motion token</th><th>Value</th><th>Use</th></tr></thead>
            <tbody>
              {[["--ease-out", "cubic-bezier(0.22, 1, 0.36, 1)", "Reveals, entrances"], ["--ease-in-out", "cubic-bezier(0.65, 0, 0.35, 1)", "Loops"], ["--ease-sheet", "cubic-bezier(0.32, 0.72, 0, 1)", "Sheets, modals"], ["--ease-spring", "cubic-bezier(0.34, 1.56, 0.64, 1)", "Ticks, pills, score"], ["--dur-instant", "80ms", "Press"], ["--dur-fast", "160ms", "Hover, label cross-fade"], ["--dur-base", "240ms", "Steps, sticky bar"], ["--dur-slow", "480ms", "Section reveals"], ["--dur-sheet", "360ms", "Sheets / modals"]].map(([a, b, c]) => (
                <tr key={a}><td><code>{a}</code></td><td><code>{b}</code></td><td>{c}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </Sec>

      <Sec id="contrast" title="Contrast note">
        <div className="sg-note">
          <p style={{ marginTop: 0 }}><b>Primary CTA labels</b> are #18143D at 20px / 800 (WCAG large text): <b>{ratio("#18143D", "#FFD166").toFixed(2)} : 1</b> on the gold end and <b>{ratio("#18143D", "#FF5F6D").toFixed(2)} : 1</b> on the coral end — AAA for large text across the whole gradient. The S size (16px / 800, header only) is AA.</p>
          <p><b>Text on canvas:</b> primary {ratio("#FFF7EC", CANVAS).toFixed(2)}, secondary {ratio("#CFC8E8", CANVAS).toFixed(2)}, muted {ratio("#9A92C4", CANVAS).toFixed(2)} (AA; use for micro-copy only). Disabled {ratio("#6B6496", CANVAS).toFixed(2)} is exempt and never the only cue.</p>
          <p><b>Focus ring</b> gold #FFD166, 3px at 3px offset: {ratio("#FFD166", CANVAS).toFixed(2)} : 1 against the canvas; primary buttons add a 2px canvas gap so the ring separates from the gold fill.</p>
          <p style={{ marginBottom: 0 }}><b>Errors</b> (#FB7185, {ratio("#FB7185", CANVAS).toFixed(2)} : 1) always pair colour with an icon and words. <code>prefers-contrast: more</code> swaps subtle borders for strong ones and muted text for secondary.</p>
        </div>
      </Sec>

      <BottomSheet open={more} onClose={() => setMore(false)} title="More relationships">
        <ul className="ds-menu">
          {([["bestie", "Bestie"], ["cofounder", "Cofounder"], ["roommate", "Roommate"]] as const).map(([v, l]) => (
            <li key={v}><button type="button" className="ds-menu__row" style={{ width: "100%", background: "none", border: 0, cursor: "pointer" }} onClick={() => { setRel(v); setMore(false); }}>
              <span style={{ display: "flex", gap: 12, alignItems: "center" }}><Icon name={v} size={20} /> <span className="ds-menu__name">{l}</span></span>
              {rel === v && <Icon name="check" size={20} />}
            </button></li>
          ))}
        </ul>
      </BottomSheet>
      <BottomSheet open={sheet} onClose={() => setSheet(false)} title="Sidereal · Lahiri" maxHeight="70svh">
        <p className="t-body" style={{ color: "var(--text-secondary)", marginTop: 0 }}>Western astrology uses the tropical zodiac, tied to the seasons. Indian astrology uses the sidereal zodiac, tied to the stars, and the Lahiri ayanamsa is the standard correction most Indian astrologers use. Your moon sign can differ by one sign between the two systems — we use the Indian one.</p>
        <Button variant="secondary" iconRight="arrow-right" onClick={() => setSheet(false)}>How we calculate</Button>
      </BottomSheet>
      <Modal open={modal} onClose={() => setModal(false)} title="Leaving already?" aside={<Mascot pose="wait" size={160} animated={false} decorative />}>
        <p className="t-body" style={{ color: "var(--text-secondary)", marginTop: 0 }}>Your score is one click away.</p>
        <div className="sg-row">
          <Button size="M" onClick={() => setModal(false)}>Finish my check</Button>
          <Button variant="tertiary" onClick={() => setModal(false)}>Not now</Button>
        </div>
      </Modal>
      <StickyBar visible={sticky} label={STICKY[stickyStep]} loading={stickyLoading} disabled={stickyStep === 1}
        onClick={() => toast(stickyStep === 1 ? "Pointing at the first invalid field…" : "Sticky bar tapped")} />
    </main>
  );
}
