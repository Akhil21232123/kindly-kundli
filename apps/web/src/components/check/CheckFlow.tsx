"use client";
/**
 * The check form, states A–D (PRD 01 §3.5.1–3.5.4, §4.3, §5.4–5.5, §6.2–6.4; PRD 02 §3.2, §4.2, §4.5, §5.5–5.7).
 *   <CheckFlow variant="inline" />     mobile S4 (#check): owns the sticky action bar state machine.
 *   <CheckFlow variant="hero-card" />  desktop hero form card (#check-card): owns the header CTA + exit intent.
 * Both variants share one store, so either can be visible. Listens for `aa:open-check` (hero / inline CTAs):
 * scrolls to the visible form and focuses the first empty field.
 */
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import {
  BottomSheet, Button, Checkbox, Chip, Chips, CityCombobox, DateSegments, Icon, Mascot, Skeleton, StickyBar,
  TextInput, TimeInput, Toggle, pointAt, useHeaderCta, useIsDesktop, useReducedMotion, type ChipOption,
} from "@/components/ds";
import { track } from "@/lib/analytics";
import { tierPrice } from "@/lib/pricing";
import { COPY, flowStore, personErrors, restoreFlow, setFlow, useFlow, type FieldKey, type FlowState, type Person } from "./flowStore";
import { ExitIntent } from "./ExitIntent";
import { localChecks, RELS, type LocalCheck, type Relationship } from "./lib";
import { resetFlowForNewCheck, submitCheck } from "./submit";
import "./check.css";

type Variant = "inline" | "hero-card";

const MAIN_MOBILE: Relationship[] = ["partner", "crush", "ex"];
const MAIN_DESKTOP: Relationship[] = ["partner", "crush", "ex", "bestie"];
const ALL: Relationship[] = ["partner", "crush", "ex", "bestie", "cofounder", "roommate"];
const PROGRESS_COPY = ["Pulling Saturn's location…", "Counting your 36 gunas…", "Writing your roast…"];

let step1Started = false;

const omit = (o: Partial<Record<FieldKey, string>>, k: FieldKey) => { const n = { ...o }; delete n[k]; return n; };
const isShown = (el: HTMLElement | null) => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden";

/** Intersection ratio of an element (or selector) ≥ threshold. */
function useInView(target: React.RefObject<HTMLElement | null> | string, threshold: number, dep: unknown = 0) {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    let io: IntersectionObserver | null = null;
    let tries = 0, timer = 0;
    const attach = () => {
      const el = typeof target === "string" ? document.querySelector<HTMLElement>(target) : target.current;
      if (!el) { if (tries++ < 5) timer = window.setTimeout(attach, 600); return; }
      io = new IntersectionObserver(([e]) => setInView(e.isIntersecting && e.intersectionRatio >= threshold - 0.001), { threshold: [0, threshold, 1] });
      io.observe(el);
    };
    attach();
    return () => { clearTimeout(timer); io?.disconnect(); };
  }, [target, threshold, dep]);
  return inView;
}

function stepValid(s: FlowState, step: 1 | 2) {
  const side = step === 1 ? "a" : "b";
  return Object.keys(personErrors(s[side], side)).length === 0 && (step === 1 || s.consent);
}

export function CheckFlow({ variant }: { variant: Variant }) {
  const s = useFlow();
  const router = useRouter();
  const desk = useIsDesktop();
  const rm = useReducedMotion();
  const hero = variant === "hero-card";
  const rootRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const stepStart = useRef(0);
  const lastH = useRef(0);
  const [moreOpen, setMoreOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [blurred, setBlurred] = useState<Record<string, boolean>>({});
  const [lastCheck, setLastCheck] = useState<LocalCheck | null>(null);
  const [popLabel, setPopLabel] = useState(false);

  useEffect(() => { restoreFlow(); setLastCheck(localChecks()[0] ?? null); }, []);
  useEffect(() => { stepStart.current = performance.now(); }, [s.step]);
  // computing / error / done replace the form: keep the card's top (mascot + status copy) in view
  useEffect(() => {
    const root = rootRef.current;
    if (!root || !isShown(root) || !((s.phase === "computing" && s.stage === 2) || s.phase === "error")) return;
    if (root.getBoundingClientRect().top < 64) root.scrollIntoView({ behavior: rm ? "auto" : "smooth", block: "start" });
  }, [s.phase, s.stage, rm]);

  /* ----- open from a CTA (hero, sticky, header, inline CTAs on the home page) ----- */
  const open = useCallback(() => {
    setFlow({ started: true });
    const root = rootRef.current;
    if (!root || !isShown(root)) return false;
    const st = flowStore.get();
    if (st.phase === "form" || st.phase === "offline") {
      const fields = Array.from(root.querySelectorAll<HTMLElement>("[data-step] [data-f]"));
      const empty = fields.find((f) => { const i = f.querySelector("input"); return i && !i.value; }) ?? fields[0];
      empty?.querySelector<HTMLInputElement>("input")?.focus({ preventScroll: true });
    }
    root.scrollIntoView({ behavior: rm ? "auto" : "smooth", block: hero ? "center" : "start" });
    return true;
  }, [hero, rm]);

  useEffect(() => {
    const on = (e: Event) => {
      const ev = e as Event & { __aaHandled?: boolean };
      if (ev.__aaHandled) return;
      if (open()) ev.__aaHandled = true;
    };
    window.addEventListener("aa:open-check", on);
    return () => window.removeEventListener("aa:open-check", on);
  }, [open]);

  /* ----- step heading focus on step change (PRD 01 AC-20/56, PRD 02 AC-14) ----- */
  const focusHeading = useCallback(() => {
    requestAnimationFrame(() => {
      const root = rootRef.current;
      if (!root || !isShown(root)) return;
      const h = root.querySelector<HTMLElement>("[data-step-heading]");
      h?.focus({ preventScroll: true });
      const top = root.getBoundingClientRect().top;
      if (top < 60 || top > window.innerHeight * 0.5) root.scrollIntoView({ behavior: rm ? "auto" : "smooth", block: "start" });
    });
  }, [rm]);

  /* ----- Next / Reveal ----- */
  const next = useCallback((viaKeyboard = false) => {
    const st = flowStore.get();
    if (st.phase === "computing") return;
    if (st.phase === "done" && st.resultId) { router.push(`/check/${st.resultId}`); return; }
    setFlow({ started: true });
    const side = st.step === 1 ? "a" : "b";
    const errs: Partial<Record<FieldKey, string>> = { ...personErrors(st[side], side) };
    if (st.step === 2 && !st.consent) errs.consent = COPY.consent;
    const root = rootRef.current;
    const stepEl = root?.querySelector<HTMLElement>("[data-step]");
    const domBad = stepEl ? Array.from(stepEl.querySelectorAll<HTMLElement>("[data-f]")).filter((f) => f.querySelector('[aria-invalid="true"]')) : [];
    if (Object.keys(errs).length || domBad.length) {
      setFlow((x) => ({ tried: { ...x.tried, [st.step]: true } }));
      for (const [k, v] of Object.entries(errs)) track("field_error", { field: k.replace(/^[ab]\./, "").replace("place_id", "city"), side: k.slice(0, 1), error_code: v === COPY.consent ? "consent" : "required" });
      requestAnimationFrame(() => {
        const fields = stepEl ? Array.from(stepEl.querySelectorAll<HTMLElement>("[data-f]")) : [];
        const first = fields.find((f) => errs[f.dataset.f as FieldKey] || f.querySelector('[aria-invalid="true"]'));
        if (first) pointAt(first);
      });
      return;
    }
    if (viaKeyboard && desk) track("keyboard_submit", { step: st.step });
    const ms = Math.round(performance.now() - stepStart.current);
    if (st.step === 1) {
      track("form_step1_complete", { time_known: !!st.a.time, ms_in_step: ms });
      setFlow({ step: 2, dir: 1, serverErrors: {} });
      setPopLabel(true);
      focusHeading();
    } else {
      track("form_step2_complete", { time_known: !!st.b.time, ms_in_step: ms });
      lastH.current = bodyRef.current?.offsetHeight ?? 0;
      void submitCheck(router);
    }
  }, [desk, focusHeading, router]);

  const back = () => { setFlow({ step: 1, dir: -1 }); focusHeading(); };

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key !== "Enter" || e.defaultPrevented || e.nativeEvent.isComposing) return;
    const t = e.target as HTMLElement;
    if (t.tagName !== "INPUT" || (t as HTMLInputElement).type === "checkbox") return;
    e.preventDefault();
    next(true);
  }

  /* ----- field helpers ----- */
  function setPerson(side: "a" | "b", patch: Partial<Person>, key: FieldKey) {
    setFlow((x) => ({ [side]: { ...x[side], ...patch }, serverErrors: omit(x.serverErrors, key), started: true }) as Partial<FlowState>);
  }
  const err = (k: FieldKey, missing: boolean, copy: string) => s.serverErrors[k] ?? (s.tried[s.step] && missing ? copy : undefined);

  function relChange(v: Relationship) {
    setFlow({ rel: v, started: true });
    track("relationship_select", { type: v });
  }

  /* ----- render pieces ----- */
  const main = hero || desk ? MAIN_DESKTOP : MAIN_MOBILE;
  const inMore = !main.includes(s.rel);
  const relOptions: ChipOption<Relationship>[] = main.map((r) => ({ value: r, label: RELS[r].label, icon: RELS[r].icon }));
  const relRow = (
    <div>
      <p id={`${variant}-relq`} className={hero ? "t-micro mb-2 text-secondary" : "t-h4 mb-3"}>Who are we checking?</p>
      <Chips<Relationship> label="Who are we checking?" options={relOptions} value={inMore ? null : s.rel} onChange={relChange}
        className="ck-relchips"
        after={
          <Chip icon={inMore ? RELS[s.rel].icon : undefined} trailingIcon="chevron" className={inMore ? "is-on" : undefined}
            aria-haspopup="dialog" aria-expanded={moreOpen} onClick={() => setMoreOpen(true)}>
            {inMore ? RELS[s.rel].label : "More"}
          </Chip>
        } />
    </div>
  );

  const person = (side: "a" | "b") => {
    const p = s[side];
    const self = side === "a";
    const k = (f: string) => `${side}.${f}` as FieldKey;
    const nickErr = err(k("nick"), !p.nick.trim(), COPY.nick);
    return (
      <div className="ck-fields">
        <div data-f={k("nick")}>
          <TextInput
            label={self ? "Your name or nickname" : "Their name or nickname"}
            placeholder={self ? "e.g. Riya" : "e.g. Arjun"}
            name={self ? "nickname" : "partner_nick"}
            autoComplete={self ? "nickname" : "off"} autoCapitalize="words" enterKeyHint="next" maxLength={24}
            value={p.nick} error={nickErr} valid={!!p.nick.trim() && blurred[k("nick")]}
            onChange={(e) => setPerson(side, { nick: e.target.value }, k("nick"))}
            onBlur={() => setBlurred((b) => ({ ...b, [k("nick")]: true }))}
            onAutofill={() => setBlurred((b) => ({ ...b, [k("nick")]: true }))}
            onFocus={self && !step1Started ? () => { step1Started = true; track("form_step1_start"); } : undefined}
          />
        </div>
        <div className="ck-row2">
          <div data-f={k("dob")}>
            <DateSegments mode={self ? "self" : "other"} name="partner" value={p.dob}
              label={self ? "Your date of birth" : "Their date of birth"}
              error={err(k("dob"), !p.dob, COPY.dob)}
              onChange={(iso) => setPerson(side, { dob: iso }, k("dob"))} />
          </div>
          <div data-f={k("time")}>
            <TimeInput value={p.time} label="Birth time" error={s.serverErrors[k("time")]}
              onChange={(v) => setPerson(side, { time: v }, k("time"))} />
          </div>
        </div>
        <div data-f={k("place_id")}>
          <CityCombobox value={p.city} name={self ? "birth_city" : "partner_birth_city"}
            label={self ? "Your birth city" : "Their birth city"}
            error={err(k("place_id"), !p.city, COPY.place)}
            onChange={(c) => setPerson(side, { city: c }, k("place_id"))} />
        </div>
      </div>
    );
  };

  const sameTwice = s.step === 2 && s.a.nick.trim() && s.a.nick.trim().toLowerCase() === s.b.nick.trim().toLowerCase() && s.a.dob && s.a.dob === s.b.dob;
  const stepLabel = s.step === 1 ? "Step 1 of 2 — You" : `Step 2 of 2 — ${RELS[s.rel].them}`;
  const progress = (
    <div className="space-y-2">
      <div className="ck-progress" aria-hidden="true"><span className="is-on" /><span className={s.step === 2 ? "is-on" : ""} /></div>
      <h3 data-step-heading tabIndex={-1} className="ck-heading t-micro text-secondary" aria-live="polite">
        <span className={`ck-steplabel${popLabel && s.step === 2 ? " is-pop" : ""}`} onAnimationEnd={() => setPopLabel(false)}>
          {hero && desk ? (s.step === 1 ? "Step 1 of 2" : "Step 2 of 2") : stepLabel}
        </span>
      </h3>
    </div>
  );

  const backBtn = (
    <button type="button" className="ds-btn ds-btn--tertiary -my-2" onClick={back}>
      <span className="ds-btn__inner"><Icon name="arrow-left" size={18} /><span className="ds-btn__label">Edit you</span></span>
    </button>
  );
  const computing = s.phase === "computing";
  const btnLabel = s.step === 1 ? "Next — about them →" : "Reveal our score →";

  let body: ReactNode;
  if (s.phase === "done") {
    body = <DoneView s={s} onNew={() => { resetFlowForNewCheck(); focusHeading(); }} />;
  } else if (s.phase === "error") {
    body = (
      <div className="ck-fade grid justify-items-center gap-4 py-4 text-center" role="alert">
        <Mascot pose="error" size={96} animated={false} decorative />
        <p className="t-h4">{s.errorMsg ?? "The stars timed out. Your details are still here."}</p>
        <Button variant="primary" size="M" block iconRight="refresh" onClick={() => void submitCheck(router)}>Retry</Button>
        <Button variant="tertiary" onClick={() => setFlow({ phase: "form" })}>Edit details</Button>
      </div>
    );
  } else if (computing && s.stage === 2) {
    body = (
      <div className="ck-fade grid content-center justify-items-center gap-4 py-2 text-center" style={{ minHeight: lastH.current || undefined }} aria-busy="true">
        <Mascot pose="reading" size={hero && desk ? 140 : 120} decorative />
        <p className="t-h4" aria-live="polite">{PROGRESS_COPY[Math.min(2, s.progress)]}</p>
        {s.slow && <p className="t-micro text-secondary" aria-live="polite">Taking longer than usual — still on it</p>}
        <div className="grid w-full max-w-[300px] gap-3" aria-hidden="true">
          <Skeleton height={20} width="60%" style={{ justifySelf: "center" }} />
          <Skeleton height={64} width="44%" radius={12} style={{ justifySelf: "center" }} />
          <Skeleton height={14} />
          <Skeleton height={14} width="80%" />
        </div>
      </div>
    );
  } else {
    body = (
      <div className="ck-steps" onKeyDown={onKeyDown}>
        {s.step === 1 ? (
          <div key="s1" data-step="1" data-dir={s.dir} className="ck-step space-y-5">
            {hero && desk && lastCheck && !s.started && (
              <p className="t-micro text-secondary">
                Welcome back — start a new check{" "}
                <a className="font-semibold text-gold-400 underline-offset-4 hover:underline" href={`/check/${lastCheck.id}`}>or open your last one</a>
              </p>
            )}
            {relRow}
            {progress}
            {person("a")}
          </div>
        ) : (
          <div key="s2" data-step="2" data-dir={s.dir} className="ck-step space-y-5">
            {!(hero && desk) && backBtn}
            {progress}
            {person("b")}
            {sameTwice && <p className="t-micro text-gold-400">Dating yourself? Respect.</p>}
            <div className="space-y-1">
              <Toggle checked={s.hideNames} onChange={(v) => setFlow({ hideNames: v })} label="Hide names on share cards" description="Cards read Person A × Person B" />
              <div data-f="consent" className={`ck-consent${s.tried[2] && !s.consent ? " is-invalid" : ""}`}>
                <Checkbox name="consent" checked={s.consent} onChange={(v) => setFlow((x) => ({ consent: v, serverErrors: omit(x.serverErrors, "consent") }))}
                  error={(s.tried[2] && !s.consent) || s.serverErrors.consent ? COPY.consent : undefined}>
                  I&apos;m 18+ and okay using their birth details for a just-for-fun check. Auto-deleted in 30 days.{" "}
                  <a href="/privacy" className="font-semibold text-gold-400 underline underline-offset-2"
                    onClick={(e) => { e.preventDefault(); e.stopPropagation(); setPrivacyOpen(true); }}>Privacy</a>
                </Checkbox>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  const showBtn = s.phase === "form" || s.phase === "offline" || (computing && s.stage < 2);
  return (
    <div ref={rootRef} className={`ck-card${hero ? " ck-card--hero" : ""}`} data-checkflow={variant}>
      {hero && (
        <div className="mb-5 flex items-baseline justify-between gap-3">
          <h2 className="t-h4" style={{ fontSize: desk ? 22 : undefined }}>Check your match</h2>
          {desk && s.step === 2 && (s.phase === "form" || s.phase === "offline") && <span className="-my-3">{backBtn}</span>}
        </div>
      )}
      <div ref={bodyRef}>{body}</div>
      {showBtn && (
        <div className="mt-6 space-y-3">
          {s.phase === "offline" && (
            <p className="t-micro flex items-center gap-2 text-warning-500" role="status"><Icon name="info" size={16} />You&apos;re offline — we&apos;ll check as soon as you&apos;re back</p>
          )}
          <Button ref={btnRef} variant="primary" size={hero ? "M" : "L"} block loading={computing && s.stage >= 1} loadingLabel="Reading the stars…"
            onClick={() => next(false)}>{btnLabel}</Button>
          <p className="ck-reassure">
            <span><Icon name="login-off" size={14} />No login</span>
            <span><Icon name="card-off" size={14} />No card</span>
            <span><Icon name="clock" size={14} />Result in 30 sec</span>
          </p>
          {hero && <WeekCounter />}
        </div>
      )}

      <BottomSheet open={moreOpen} onClose={() => setMoreOpen(false)} title="Who are we checking?">
        <ul className="grid gap-1 pb-2">
          {ALL.filter((r) => !main.includes(r)).map((r) => (
            <li key={r}>
              <button type="button" className={`ds-menu__row w-full${s.rel === r ? " text-gold-400" : ""}`} aria-pressed={s.rel === r}
                onClick={() => { relChange(r); setMoreOpen(false); }}>
                <span className="flex items-center gap-3"><Icon name={RELS[r].icon} size={20} />{RELS[r].label}</span>
                {s.rel === r && <Icon name="check" size={18} />}
              </button>
            </li>
          ))}
        </ul>
      </BottomSheet>
      <BottomSheet open={privacyOpen} onClose={() => setPrivacyOpen(false)} title="What happens to the birth details" maxHeight="70svh">
        <div className="t-body space-y-3 pb-2 text-secondary">
          <p>We use them only to compute the two charts. They auto-delete after 30 days and are never sold.</p>
          <p>The AI that writes the roast never sees names or birth details, only the computed chart facts.</p>
          <p>You can delete a check any time from My checks.</p>
          <a href="/privacy" className="font-semibold text-gold-400 underline underline-offset-2">Read the full privacy policy</a>
        </div>
      </BottomSheet>

      {variant === "inline" && <FlowStickyBar next={next} open={open} twinRef={btnRef} showTwin={showBtn} />}
      {hero && <FlowHeaderCta rootRef={rootRef} open={open} lastCheck={lastCheck} />}
      {hero && (
        <ExitIntent enabled={s.started && (s.phase === "form" || s.phase === "offline" || s.phase === "error")}
          title="Leaving already? Your score is one click away." primary="Finish my check" onPrimary={open} secondary="Not now" />
      )}
    </div>
  );
}

function DoneView({ s, onNew }: { s: FlowState; onNew: () => void }) {
  const sum = s.resultSummary;
  return (
    <div className="ck-fade grid justify-items-center gap-3 py-2 text-center">
      <Mascot pose="reveal" size={72} animated={false} decorative />
      <p className="t-kicker">Your result is ready</p>
      {sum && <p className="t-h3">{sum.names[0]} × {sum.names[1]}</p>}
      {sum && <p className="t-micro text-secondary">Score starts with <span className="t-mono text-gold-400">{sum.firstDigit}</span></p>}
      <Button variant="primary" size="M" block href={`/check/${s.resultId}`}>See my result →</Button>
      <Button variant="tertiary" onClick={onNew}>Start a new check</Button>
    </div>
  );
}

/** "38,412 kundlis checked this week" (real, hidden < 1,000; space reserved with a method line). */
function WeekCounter() {
  const [n, setN] = useState<number | null>(null);
  useEffect(() => {
    fetch("/api/stats/week").then((r) => (r.ok ? r.json() : null)).then((j) => setN(j?.freeResults7d ?? 0)).catch(() => setN(0));
  }, []);
  return (
    <p className="t-micro h-5 text-center text-muted">
      {n !== null && n >= 1000
        ? <><span className="t-mono font-bold text-gold-400">{n.toLocaleString("en-IN")}</span> kundlis checked this week</>
        : "Built on Swiss Ephemeris"}
    </p>
  );
}

/* ---------- Mobile sticky action bar (PRD 01 §4.3) ---------- */
function FlowStickyBar({ next, open, twinRef, showTwin }: { next: (kb?: boolean) => void; open: () => boolean; twinRef: React.RefObject<HTMLButtonElement | null>; showTwin: boolean }) {
  const s = useFlow();
  const router = useRouter();
  const heroVisible = useInView("#hero-cta", 0.5);
  const twinVisible = useInView(twinRef, 0.5, showTwin);
  let label = "Check our match — free", state = "check", loading = false, disabled = false, helper: string | undefined;
  let action = () => { open(); };
  if (s.phase === "computing") { label = "Reading the stars…"; loading = true; state = "reveal"; }
  else if (s.phase === "done") { label = "See my result →"; state = "reveal"; action = () => { if (s.resultId) router.push(`/check/${s.resultId}`); }; }
  else if (s.phase === "error") { label = "Try again →"; state = "reveal"; action = () => void submitCheck(router); }
  else if (s.started) {
    const valid = stepValid(s, s.step);
    label = s.step === 1 ? "Next — about them →" : "Reveal our score →";
    state = s.step === 1 ? "next" : "reveal";
    disabled = !valid;
    if (s.phase === "offline") helper = "You're offline — we'll check as soon as you're back";
    else if (!valid) helper = s.step === 2 && !s.consent && Object.keys(personErrors(s.b, "b")).length === 0 ? "Tick the consent box to continue" : "Some details are missing";
    action = () => next(false);
  }
  const visible = !heroVisible && !(showTwin && twinVisible);
  return (
    <StickyBar visible={visible} label={label} loading={loading} disabled={disabled} helper={helper}
      onClick={() => { track("sticky_cta_tap", { bar_state: state }); action(); }} />
  );
}

/* ---------- Desktop header CTA (PRD 02 §4.2) ---------- */
function FlowHeaderCta({ rootRef, open, lastCheck }: { rootRef: React.RefObject<HTMLDivElement | null>; open: () => boolean; lastCheck: LocalCheck | null }) {
  const s = useFlow();
  const router = useRouter();
  const cardVisible = useInView(rootRef, 0.25);
  const tap = (fn: () => void) => () => { track("header_cta_tap", {}); fn(); };
  let cta: Parameters<typeof useHeaderCta>[0] = null;
  if (!cardVisible) {
    if (s.phase === "done" && s.resultId) cta = { label: `Unlock for ${tierPrice("match")} →`, onClick: tap(() => router.push(`/check/${s.resultId}`)) };
    else if (s.started) cta = { label: "Finish your check →", onClick: tap(open) };
    else if (lastCheck?.unlocked) cta = { label: "View my report", href: `/check/${lastCheck.id}`, variant: "secondary" };
    else cta = { label: "Check our match — free", onClick: tap(open) };
  }
  useHeaderCta(cta);
  return null;
}

export default CheckFlow;
