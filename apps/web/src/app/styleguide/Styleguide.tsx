"use client";
/** /styleguide — design v3 "Instrument": every DS component in every state, the brand mark, type, tokens, contrast. */
import { useRef, useState, type ReactNode } from "react";
import {
  Accordion, BottomSheet, Button, Card, Checkbox, Chip, Chips, CityCombobox, CORE_ICONS, DateSegments, Icon, ICON_NAMES,
  Modal, Odometer, Segmented, ShareCard, Skeleton, SkeletonText, StickyBar, TextInput, TimeInput, Toggle, Tooltip, toast,
  useHeaderCta, Wordmark, type City,
} from "@/components/ds";
import { ComputeLog, KundliChart, SaturnMark, SealedScore, SplitFlap } from "@/components/instrument";
import { TIERS, tierPrice, type TierId } from "@/lib/pricing";

// ---------- tokens (hex shown as documentation; swatches paint with the CSS variables) ----------
type Sw = { v: string; hex: string; role: string };
const COLOURS: Sw[] = [
  { v: "--paper", hex: "#F2EFE6", role: "Page" },
  { v: "--paper-2", hex: "#E8E4D8", role: "Bands, stripes, input fill" },
  { v: "--paper-3", hex: "#DCD7C8", role: "Pressed, tracks" },
  { v: "--ink", hex: "#14130F", role: "Text, rules, panels" },
  { v: "--ink-2", hex: "#3D3B35", role: "Secondary text" },
  { v: "--ink-3", hex: "#5F5B52", role: "Muted labels" },
  { v: "--signal", hex: "#FF4A1C", role: "The one accent: primary fill, planets, live dot" },
  { v: "--signal-ink", hex: "#B02D0A", role: "Signal as text" },
  { v: "--verify", hex: "#1F6B47", role: "Trust zone only: Pay, lock" },
  { v: "--error", hex: "#B3261E", role: "Errors" },
];
const TYPE: { cls: string; name: string; spec: string; sample: ReactNode }[] = [
  { cls: "t-hero", name: "Hero", spec: "Archivo 840 · wdth 66 · 48–116px / 0.9", sample: <>Kindly check your <span style={{ color: "var(--signal-ink)" }}>kundli</span>.</> },
  { cls: "t-h2", name: "Section title", spec: "Archivo 800 · wdth 72 · 34 / 56px", sample: "The maths is real." },
  { cls: "t-h3", name: "Sub-head", spec: "Archivo 760 · wdth 80 · 24 / 28px", sample: "Ashtakoota" },
  { cls: "t-body-l", name: "Body large", spec: "IBM Plex Sans 400 · 17 / 19px", sample: "Swiss Ephemeris maths, the classical 36-point Guna Milan." },
  { cls: "t-body", name: "Body", spec: "IBM Plex Sans 400 · 16 / 17px", sample: "Birth details auto-delete after 30 days." },
  { cls: "t-label", name: "Label / eyebrow", spec: "IBM Plex Mono 500 · 11px · caps · 0.08em", sample: "FIG. 01 — THE SKY RIGHT NOW · 11 DEC 2026 · 18:42 IST" },
  { cls: "t-data", name: "Data", spec: "IBM Plex Mono 400 · 13 / 15px · tabular", sample: "SA 12°49′ MEENA · 26.92°N 75.79°E" },
  { cls: "t-price-l", name: "Price", spec: "IBM Plex Mono 500 · 32 / 56px", sample: tierPrice("match") },
];

function lum(hex: string) {
  const c = hex.replace("#", "").match(/../g)!.map((x) => parseInt(x, 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const PAPER = "#F2EFE6";

function Sec({ id, n, title, lede, children }: { id: string; n: string; title: string; lede?: string; children: ReactNode }) {
  return (
    <section id={id} className="sg-sec" aria-labelledby={`${id}-h`}>
      <div className="sg-rl"><span>§ {n}</span><span>{title}</span><a href="#top">Top ↑</a></div>
      <h2 id={`${id}-h`} className="sg-h2">{title}</h2>
      {lede && <p className="sg-lede">{lede}</p>}
      {children}
    </section>
  );
}

const REL = [
  { value: "partner", label: "Partner", icon: "partner" },
  { value: "crush", label: "Crush", icon: "crush" },
  { value: "ex", label: "Ex", icon: "ex" },
] as const;
type Rel = (typeof REL)[number]["value"] | "bestie" | "cofounder" | "roommate";
const STATES = ["default", "hover", "pressed", "focus", "loading", "disabled"] as const;
const forced = (st: (typeof STATES)[number]) => (st === "hover" ? "sg-hover" : st === "pressed" ? "sg-active" : st === "focus" ? "sg-focus" : undefined);

export default function Styleguide() {
  const ctaRef = useRef<HTMLButtonElement>(null);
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
  const [sealed, setSealed] = useState(true);
  useHeaderCta(headerOn ? { label: "Check our match — free", onClick: () => ctaRef.current?.focus() } : null);

  const tier: TierId = people === "1" ? "single" : people === "2" ? "match" : "squad";
  const STICKY = ["Check our match — free", "Next — about them →", "Reveal our score →", "See my full score →", `Unlock for ${tierPrice("match")} →`];

  return (
    <main className="sg" id="top">
      <div className="sg-rl"><span>Doc · Design system</span><span>v3 · Instrument</span><span>docs/design-v3.md</span></div>
      <h1 className="t-hero sg-title">Styleguide</h1>
      <p className="sg-lede">
        Every component, every state. Paper and ink, one signal, square corners, rules instead of shadows, mono for every number.
        Tokens from <code>styles/tokens.css</code>, prices from <code>lib/pricing.ts</code>. Real pages show one primary per viewport; this page shows them side by side on purpose.
      </p>
      <nav aria-label="Sections" className="sg-toc">
        {[["brand", "Mark"], ["buttons", "Buttons"], ["forms", "Data entry"], ["toggles", "Toggles"], ["panels", "Panels"], ["overlays", "Overlays"], ["share", "Share card"], ["sticky", "Sticky bar"], ["instrument", "Instrument"], ["icons", "Icons"], ["type", "Type"], ["tokens", "Tokens"]].map(([id, l], i) => (
          <a key={id} href={`#${id}`}><span>{String(i + 1).padStart(2, "0")}</span>{l}</a>
        ))}
      </nav>

      <Sec id="brand" n="01" title="Brand mark" lede="A line-drawn Saturn (circle + tilted ring, single-weight stroke) with one signal dot where the ring crosses in front. No mascot, no characters. <Mascot> renders nothing; <MascotMark> is this mark.">
        <div className="sg-row sg-row--end">
          {[96, 48, 32, 24, 16].map((s) => <figure key={s} className="sg-fig"><SaturnMark size={s} /><figcaption>{s}px</figcaption></figure>)}
          <figure className="sg-fig sg-fig--ink"><SaturnMark size={48} tone="paper" /><figcaption>paper on ink</figcaption></figure>
          <figure className="sg-fig"><span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}><SaturnMark size={28} /><Wordmark /></span><figcaption>header lockup</figcaption></figure>
        </div>
      </Sec>

      <Sec id="buttons" n="02" title="Buttons" lede="Primary: signal fill, ink text, mono arrow; hover draws a 2px ink bar along the bottom and nudges the arrow 4px. Pay: verify fill, paper text, lock. Secondary: 1px ink outline. Tertiary: underlined text, 48px hit area. 2px radius max.">
        <div className="sg-col">
          {STATES.map((st) => (
            <div key={st} className="sg-staterow">
              <p className="sg-label">{st}</p>
              <div className="sg-row">
                {(["L", "M", "S"] as const).map((sz) => (
                  <Button key={sz} size={sz} loading={st === "loading"} disabled={st === "disabled"} className={forced(st)}>
                    {sz === "S" ? "Check free" : "Check our match — free"}
                  </Button>
                ))}
                <Button variant="pay" loading={st === "loading"} disabled={st === "disabled"} className={forced(st)}>{`Unlock for ${tierPrice("match")} with UPI`}</Button>
                <Button variant="secondary" iconRight="arrow-right" loading={st === "loading"} disabled={st === "disabled"} className={forced(st)}>See a sample report</Button>
                <Button variant="tertiary" iconLeft="clock" disabled={st === "disabled"} className={st === "hover" || st === "pressed" ? "sg-hover" : st === "focus" ? "sg-focus" : undefined}>Add birth time</Button>
              </div>
            </div>
          ))}
          <div className="sg-staterow">
            <p className="sg-label">soft-disabled</p>
            <div className="sg-row">
              <Button ref={ctaRef} aria-disabled className="is-soft-disabled" onClick={() => toast("Fill in your birth city first.", { tone: "error" })}>Next — about them</Button>
              <Button block className="sg-block">Block primary: label left, arrow right</Button>
            </div>
          </div>
        </div>
      </Sec>

      <Sec id="forms" n="03" title="Data entry" lede="A data-entry sheet: mono caps labels (numbered with .ds-numbered), paper-2 cells with a bottom rule that thickens to 2px ink on focus. Errors print in mono with an ERR tag. City options carry real coordinates.">
        <div className="sg-grid3">
          <form className="sg-col ds-numbered" onSubmit={(e) => e.preventDefault()} aria-label="Live form">
            <p className="sg-label">Live (step 1)</p>
            <Chips<Rel> label="Who are we checking?" value={rel} onChange={setRel} options={[...REL]}
              after={<Chip trailingIcon="chevron" aria-haspopup="dialog" onClick={() => setMore(true)}>More</Chip>} />
            <TextInput label="Your name or nickname" placeholder="e.g. Riya" value={name} onChange={(e) => setName(e.target.value)}
              autoComplete="nickname" autoCapitalize="words" enterKeyHint="next" maxLength={24} valid={name.trim().length > 0} />
            <DateSegments mode="self" label="Your date of birth" value={dobSelf} onChange={setDobSelf} />
            <TimeInput value={time} onChange={setTime} />
            <CityCombobox value={city} onChange={setCity} />
            {city && <p className="sg-mono">place_id {city.id} · {city.lat?.toFixed(3)}, {city.lon?.toFixed(3)}</p>}
          </form>
          <div className="sg-col ds-numbered">
            <p className="sg-label">States</p>
            <TextInput label="Default" placeholder="e.g. Arjun" defaultValue="" />
            <div className="sg-focus"><TextInput label="Focus" defaultValue="Arj" /></div>
            <TextInput label="Valid" defaultValue="Arjun" valid />
            <TextInput label="Error" defaultValue="" error="Add a name or nickname (1–24 characters)." />
            <TextInput label="Disabled" defaultValue="Arjun" disabled />
          </div>
          <div className="sg-col ds-numbered">
            <p className="sg-label">Segmented inputs</p>
            <DateSegments mode="other" label="Their date of birth" value={dobOther} onChange={setDobOther} name="partner" />
            <DateSegments mode="self" label="Date (error)" value="" onChange={() => {}} error="That date doesn't exist — check the month." />
            <TimeInput value={time2} onChange={setTime2} label="Birth time (expanded)" />
            <CityCombobox value={null} onChange={() => {}} label="City (error)" error="Pick a city from the list so we get the coordinates right." />
          </div>
        </div>
      </Sec>

      <Sec id="toggles" n="04" title="Chips, segmented, toggle, checkbox" lede="Square toggles with a 1px ink border; selected = ink fill, paper text. Rows are 48px and wholly tappable.">
        <div className="sg-grid3">
          <div className="sg-col">
            <Segmented<"AM" | "PM"> label="AM or PM" value="PM" onChange={() => {}} options={[{ value: "AM", label: "AM" }, { value: "PM", label: "PM" }]} />
            <Segmented<"1" | "2" | "3"> size="lg" label="How many people?" value={people} onChange={setPeople}
              options={[{ value: "1", label: "1 person" }, { value: "2", label: "2 people" }, { value: "3", label: "3 people" }]} />
            <div className="sg-row"><Chip>Unselected</Chip><Chip className="is-on">Selected</Chip><Chip disabled>Disabled</Chip></div>
          </div>
          <div className="sg-col">
            <Toggle checked={hide} onChange={setHide} label="Hide names on share cards" />
            <Toggle checked={!hide} onChange={(v) => setHide(!v)} label="With a description" description="Cards read “Person A × Person B” everywhere public." />
            <Toggle checked={false} onChange={() => {}} label="Disabled" disabled />
          </div>
          <div className="sg-col">
            <Checkbox checked={consent} onChange={(v) => { setConsent(v); if (v) setConsentErr(false); }} error={consentErr ? "Tick this to continue" : undefined}>
              Okay using their birth details for a just-for-fun check. Auto-deleted in 30 days. <a href="/privacy" onClick={(e) => { e.preventDefault(); setSheet(true); }}>Privacy</a>
            </Checkbox>
            <Button variant="secondary" onClick={() => setConsentErr(!consent)}>Validate</Button>
          </div>
        </div>
      </Sec>

      <Sec id="panels" n="05" title="Panels, skeleton, split-flap" lede="Card = panel: 1px ink border or a paper-2 fill, optional mono header strip (label left, id right). Trust tone (verify border) only in the payment zone. Skeletons are hatched bars. Odometer is a split-flap board.">
        <div className="sg-grid3">
          <Card label="Check your match" meta="Step 1/2">
            <p className="t-body" style={{ margin: 0, color: "var(--ink-2)" }}>A panel with a header strip.</p>
          </Card>
          <Card tone="trust" label="Secure checkout · Razorpay" meta="One-time">
            <div style={{ display: "flex", alignItems: "baseline", gap: 12 }}>
              <Odometer value={tierPrice(tier)} className="t-price-l" />
              <span className="t-body-strong">{TIERS[tier].name}</span>
            </div>
            <p className="sg-mono" style={{ color: "var(--verify)", display: "flex", gap: 8, alignItems: "center", marginTop: 12 }}><Icon name="lock" size={16} /> One-time · No auto-renew</p>
          </Card>
          <Card tone="low" label="Skeleton">
            <div style={{ display: "flex", gap: 16 }}>
              <Skeleton width={72} height={72} />
              <div style={{ flex: 1 }}><SkeletonText lines={3} /></div>
            </div>
            <Skeleton height={52} style={{ marginTop: 16 }} />
          </Card>
          <Card label="Odometer → SplitFlap" meta="score">
            <span style={{ fontSize: 64 }}><Odometer value={people === "1" ? 31 : people === "2" ? 72 : 88} /></span>
            <span className="t-data" style={{ color: "var(--ink-3)" }}> /100</span>
            <p className="sg-mono" style={{ marginTop: 12 }}>Change people above to flip it.</p>
          </Card>
        </div>
      </Sec>

      <Sec id="overlays" n="06" title="Overlays, toast, tooltip, accordion" lede="Sheets and modals are square with an ink rule, trap focus, close on Esc / scrim / swipe-down and hide the sticky bar. Toasts are mono status lines. The accordion is a ruled, numbered list.">
        <div className="sg-row">
          <Button variant="secondary" onClick={() => setSheet(true)}>Bottom sheet</Button>
          <Button variant="secondary" onClick={() => setModal(true)}>Modal (exit intent)</Button>
          <Button variant="secondary" onClick={() => toast("No worries — your result is saved.")}>Toast</Button>
          <Button variant="secondary" onClick={() => toast("Saved to My checks on this device.", { tone: "success" })}>Success toast</Button>
          <Button variant="secondary" onClick={() => toast("Payment didn't go through. You weren't charged.", { tone: "error", action: { label: "Try again", onClick: () => {} } })}>Error toast</Button>
          <Tooltip content={tierPrice("single")}><a href="#overlays" className="ds-navlink">Rashi Roast (hover 400ms)</a></Tooltip>
        </div>
        <div className="sg-static">
          <div className="ds-toast"><span className="ds-toast__icon" /><div className="ds-toast__msg">No worries — your result is saved.</div></div>
          <div className="ds-toast ds-toast--error"><span className="ds-toast__icon" /><div className="ds-toast__msg">Payment didn&apos;t go through.</div><button type="button" className="ds-toast__action">Try again</button></div>
          <span className="ds-tip-wrap"><span className="ds-tip is-on" style={{ position: "static", transform: "none" }}>{tierPrice("squad")}</span></span>
        </div>
        <div style={{ maxWidth: 720, marginTop: 24 }}>
          <Accordion defaultOpen="real" items={[
            { id: "real", title: "Is this real astrology?", content: "Yes. Planet positions come from the Swiss Ephemeris, sidereal with the Lahiri ayanamsa, and the 36-point Guna Milan is scored the classical way. The jokes are ours." },
            { id: "time", title: "What if I don't know the birth time?", content: "Skip it. We use moon-based Guna Milan and show how much the score could shift (usually ±2)." },
            { id: "price", title: `What do I get for ${tierPrice("single")} / ${tierPrice("match")} / ${tierPrice("squad")}?`, content: `${TIERS.single.name}: ${TIERS.single.blurb}. ${TIERS.match.name}: ${TIERS.match.blurb}. ${TIERS.squad.name}: ${TIERS.squad.blurb}.` },
          ]} />
        </div>
      </Sec>

      <Sec id="share" n="07" title="Share card" lede="A printed slip: mono header strip with the mark, condensed names, mono score. A '?' is a locked digit and prints as a solid ink cell; unpaid cards stay sealed.">
        <div className="sg-row" style={{ gap: 32, alignItems: "flex-start" }}>
          <ShareCard names={["Riya", "Arjun"]} signs={["Tula moon", "Kanya moon"]} score={{ text: "??/100", label: "Sealed · unlock to read" }} kicker="Partner"
            line="Graha Maitri says friends. Bhakoot says the group chat will hear about this." />
          <ShareCard names={["Riya", "Arjun"]} signs="Tula × Kanya" score={{ text: "47/100" }} kicker="Full match" line="Seventeen gunas and one shared phone charger." />
          <ShareCard variant="paper" names={["Person A", "Person B"]} signs="Vrishabha × Kumbha" score={{ text: "31/100" }} kicker="Ex" line="The stars have reviewed this situationship and filed it under ‘lessons’." />
        </div>
      </Sec>

      <Sec id="sticky" n="08" title="Sticky action bar + header CTA" lede="Mobile bar: paper with an ink top rule, 64px + safe area, label cross-fades (160ms), keyboard-aware, hidden while a sheet is open or the footer is ≥30% visible. Desktop: the header CTA slot via useHeaderCta().">
        <div className="sg-row">
          <Toggle checked={sticky} onChange={setSticky} label="Show sticky bar (mobile widths)" />
          <Button variant="secondary" onClick={() => setStickyStep((s) => (s + 1) % STICKY.length)}>Next label</Button>
          <Button variant="secondary" onClick={() => { setStickyLoading(true); window.setTimeout(() => setStickyLoading(false), 1800); }}>Loading</Button>
          <Toggle checked={headerOn} onChange={setHeaderOn} label="Header CTA (desktop)" />
        </div>
      </Sec>

      <Sec id="instrument" n="09" title="Instrument primitives" lede="Owned by src/components/instrument (full demo at /lab). Everything they draw is real data.">
        <div className="sg-grid3">
          <Card label="SealedScore" meta={sealed ? "sealed" : "open"}>
            <SealedScore sealed={sealed} value={sealed ? null : 62} size="L" />
            <div style={{ marginTop: 16 }}><Button variant="secondary" onClick={() => setSealed(!sealed)}>{sealed ? "Unseal" : "Seal"}</Button></div>
          </Card>
          <Card label="SplitFlap" meta="prices">
            <span style={{ fontSize: 40 }}><SplitFlap value={tierPrice("single")} /> <SplitFlap value={tierPrice("squad")} /></span>
          </Card>
          <Card label="KundliChart" meta="sample" padding="default">
            <KundliChart lagnaSign={0} size={220} planets={[{ id: "SU", signIndex: 10 }, { id: "MO", signIndex: 6 }, { id: "MA", signIndex: 7 }, { id: "JU", signIndex: 1 }, { id: "SA", signIndex: 1 }]} />
          </Card>
        </div>
        <div style={{ marginTop: 24, maxWidth: 720 }}>
          <ComputeLog lines={[
            { k: "RESOLVE", v: "Jaipur, RJ → 26.920°N 75.788°E · IST +05:30", status: "ok" },
            { k: "AYANAMSA", v: "Lahiri 23°52′", status: "ok" },
            { k: "MOON", v: "Tula 20°38′ · Vishakha p1", status: "ok" },
          ]} />
        </div>
      </Sec>

      <Sec id="icons" n="10" title="Icons" lede="24px grid, 1.5px stroke, square caps, currentColor. Never in coloured circles.">
        <div className="sg-icons">
          {CORE_ICONS.map((n) => <div key={n} className="sg-icon"><Icon name={n} size={24} /><span>{n}</span></div>)}
          {ICON_NAMES.filter((n) => !CORE_ICONS.includes(n)).map((n) => <div key={n} className="sg-icon"><Icon name={n} size={24} /><span>{n}</span></div>)}
        </div>
      </Sec>

      <Sec id="type" n="11" title="Type" lede="Archivo (variable, condensed via wdth) for display, IBM Plex Sans for body, IBM Plex Mono for every number, label and table cell. Sentence case; ₹ from a one-glyph font in every stack.">
        {TYPE.map((t) => (
          <div key={t.cls} className="sg-type">
            <div><b>{t.name}</b><div className="sg-mono">.{t.cls} · {t.spec}</div></div>
            <div className={t.cls}>{t.sample}</div>
          </div>
        ))}
      </Sec>

      <Sec id="tokens" n="12" title="Tokens and contrast" lede="Light theme only. Signal is rare (under ~5% of a screen). Radius 0 (2px on inputs and buttons). No elevation.">
        <table className="sg-table">
          <thead><tr><th scope="col">Token</th><th scope="col">Swatch</th><th scope="col">Hex</th><th scope="col">Role</th><th scope="col" className="num">On paper</th></tr></thead>
          <tbody>
            {COLOURS.map((c) => (
              <tr key={c.v}>
                <td><code>{c.v}</code></td>
                <td><span className="sg-chip" style={{ background: `var(${c.v})` }} /></td>
                <td><code>{c.hex}</code></td>
                <td>{c.role}</td>
                <td className="num">{ratio(c.hex, PAPER).toFixed(2)} : 1</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="sg-note">Primary label: ink on signal <b>{ratio("#14130F", "#FF4A1C").toFixed(2)} : 1</b>. Pay label: paper on verify <b>{ratio(PAPER, "#1F6B47").toFixed(2)} : 1</b>. Muted ink-3 on paper-2 <b>{ratio("#5F5B52", "#E8E4D8").toFixed(2)} : 1</b>, on paper-3 <b>{ratio("#5F5B52", "#DCD7C8").toFixed(2)} : 1</b>. Focus ring: 2px ink at 2px offset.</p>
      </Sec>

      <BottomSheet open={more} onClose={() => setMore(false)} title="More relationships">
        <ul className="ds-menu">
          {([["bestie", "Bestie"], ["cofounder", "Cofounder"], ["roommate", "Roommate"]] as const).map(([v, l]) => (
            <li key={v}><button type="button" className="ds-menu__row" style={{ width: "100%", background: "none", border: 0, borderBottom: "1px solid var(--rule)", cursor: "pointer", textAlign: "left" }} onClick={() => { setRel(v); setMore(false); }}>
              <span className="ds-menu__name">{l}</span>{rel === v ? <span aria-hidden="true">■</span> : <span />}
            </button></li>
          ))}
        </ul>
      </BottomSheet>
      <BottomSheet open={sheet} onClose={() => setSheet(false)} title="Sidereal · Lahiri" maxHeight="70svh">
        <p className="t-body" style={{ color: "var(--ink-2)", marginTop: 8 }}>Western astrology uses the tropical zodiac, tied to the seasons. Indian astrology uses the sidereal zodiac, tied to the stars; Lahiri is the standard correction. Your moon sign can differ by one sign between the two.</p>
        <Button variant="secondary" iconRight="arrow-right" onClick={() => setSheet(false)}>How we calculate</Button>
      </BottomSheet>
      <Modal open={modal} onClose={() => setModal(false)} title="Leaving already?">
        <p className="t-body" style={{ color: "var(--ink-2)", marginTop: 0 }}>Your result is one click away.</p>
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
