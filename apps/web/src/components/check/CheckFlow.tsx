"use client";
/**
 * The check form, states A–D (PRD 01 §3.5.1–3.5.4, §4.3, §5.4–5.5, §6.2–6.4; PRD 02 §3.2, §4.2, §4.5, §5.5–5.7),
 * set as a v3 "data-entry sheet" (design v3 §5): numbered mono fields, square segmented relationship toggles,
 * `STEP 1/2 · YOU` with a thin progress rule, city coordinates under the city field, and a real compute log while
 * the check runs (design v3 §7.4).
 *   <CheckFlow variant="inline" />     mobile S4 (#check): owns the sticky action bar state machine.
 *   <CheckFlow variant="hero-card" />  desktop hero form card (#check-card): owns the header CTA + exit intent.
 * Both variants share one store, so either can be visible. Listens for `aa:open-check` (hero / inline CTAs):
 * scrolls to the visible form and focuses the first empty field.
 * No consent checkbox: revealing confirms 18+ (mono line under the Reveal button); the request sends consent: true.
 */
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import {
  BottomSheet, Button, CityCombobox, DateSegments, StickyBar, TextInput, TimeInput, Toggle, pointAt,
  useHeaderCta, useIsDesktop, useReducedMotion,
} from "@/components/ds";
import { ComputeLog, SealedScore } from "@/components/instrument";
import { track } from "@/lib/analytics";
import { tierPrice } from "@/lib/pricing";
import { cityGeo, fmtCoords, loadGeo } from "./compute";
import { COPY, flowStore, personErrors, restoreFlow, setFlow, useFlow, type FieldKey, type FlowState, type Person } from "./flowStore";
import { ExitIntent } from "./ExitIntent";
import { localChecks, RELS, type LocalCheck, type Relationship } from "./lib";
import { resetFlowForNewCheck, submitCheck } from "./submit";
import "./check.css";

type Variant = "inline" | "hero-card";

const MAIN_MOBILE: Relationship[] = ["partner", "crush", "ex"];
const MAIN_DESKTOP: Relationship[] = ["partner", "crush", "ex", "bestie"];
const ALL: Relationship[] = ["partner", "crush", "ex", "bestie", "cofounder", "roommate"];
export const CONSENT_LINE = "By revealing, you confirm you're 18+ and okay using their details";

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
  return Object.keys(personErrors(s[side], side)).length === 0;
}

/** Mono caps label with a field number: `01 · YOUR NAME` (the number is not read out). */
const L = (n: number, text: string) => <><span className="ck-no" aria-hidden="true">{String(n).padStart(2, "0")} ·</span> {text}</>;

/** Elapsed time since submit, in mono (real). */
function Elapsed({ t0 }: { t0: number }) {
  const [ms, setMs] = useState(0);
  useEffect(() => {
    let raf = 0;
    const tick = () => { setMs(performance.now() - t0); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [t0]);
  return <span className="ck-timer">T+{(ms / 1000).toFixed(2).padStart(5, "0")}s</span>;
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
  const [, setGeoReady] = useState(0);

  useEffect(() => { restoreFlow(); setLastCheck(localChecks()[0] ?? null); }, []);
  useEffect(() => { stepStart.current = performance.now(); }, [s.step]);
  // coordinates for the city line + compute log: fetched once the form is in use
  useEffect(() => { if (s.started) void loadGeo().then(() => setGeoReady((n) => n + 1)); }, [s.started]);
  // computing / error / done replace the form: keep the sheet's top (status) in view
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
    const root = rootRef.current;
    const stepEl = root?.querySelector<HTMLElement>("[data-step]");
    const domBad = stepEl ? Array.from(stepEl.querySelectorAll<HTMLElement>("[data-f]")).filter((f) => f.querySelector('[aria-invalid="true"]')) : [];
    if (Object.keys(errs).length || domBad.length) {
      setFlow((x) => ({ tried: { ...x.tried, [st.step]: true } }));
      for (const k of Object.keys(errs)) track("field_error", { field: k.replace(/^[ab]\./, "").replace("place_id", "city"), side: k.slice(0, 1), error_code: "required" });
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
  const segRef = useRef<HTMLDivElement>(null);
  function segKey(e: KeyboardEvent<HTMLDivElement>) {
    if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
    e.preventDefault();
    const i = main.indexOf(s.rel);
    const n = main[(Math.max(0, i) + (e.key === "ArrowRight" ? 1 : main.length - 1)) % main.length];
    relChange(n);
    requestAnimationFrame(() => segRef.current?.querySelector<HTMLButtonElement>(`[data-rel="${n}"]`)?.focus());
  }
  const relRow = (
    <div>
      <p id={`${variant}-relq`} className="ck-lbl"><b>Who are we checking?</b></p>
      <div ref={segRef} className="ck-seg" role="radiogroup" aria-labelledby={`${variant}-relq`} onKeyDown={segKey}>
        {main.map((r) => {
          const on = s.rel === r;
          return (
            <button key={r} type="button" role="radio" aria-checked={on} data-rel={r} tabIndex={on || (inMore && r === main[0]) ? 0 : -1}
              onClick={() => relChange(r)}>{RELS[r].label}</button>
          );
        })}
        <button type="button" className={inMore ? "is-on" : undefined} aria-haspopup="dialog" aria-expanded={moreOpen} onClick={() => setMoreOpen(true)}>
          {inMore ? RELS[s.rel].label : "More"}<span className="ck-caret" aria-hidden="true">▾</span>
        </button>
      </div>
    </div>
  );

  const person = (side: "a" | "b") => {
    const p = s[side];
    const self = side === "a";
    const n0 = self ? 1 : 5;
    const k = (f: string) => `${side}.${f}` as FieldKey;
    const nickErr = err(k("nick"), !p.nick.trim(), COPY.nick);
    const g = cityGeo(p.city?.id);
    return (
      <div className="ck-fields">
        <div data-f={k("nick")}>
          <TextInput
            label={L(n0, self ? "Your name or nickname" : "Their name or nickname")}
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
              label={L(n0 + 1, self ? "Your date of birth" : "Their date of birth")}
              error={err(k("dob"), !p.dob, COPY.dob)}
              onChange={(iso) => setPerson(side, { dob: iso }, k("dob"))} />
          </div>
          <div data-f={k("time")}>
            <TimeInput value={p.time} label={L(n0 + 2, self ? "Your birth time" : "Their birth time")} error={s.serverErrors[k("time")]}
              onChange={(v) => setPerson(side, { time: v }, k("time"))} />
          </div>
        </div>
        <div data-f={k("place_id")} onFocusCapture={() => void loadGeo().then(() => setGeoReady((x) => x + 1))}>
          <CityCombobox value={p.city} name={self ? "birth_city" : "partner_birth_city"}
            label={L(n0 + 3, self ? "Your birth city" : "Their birth city")}
            error={err(k("place_id"), !p.city, COPY.place)}
            helper={p.city && g ? <span className="ck-geo"><b>{fmtCoords(g)}</b> · {g.tz}</span> : undefined}
            onChange={(c) => setPerson(side, { city: c }, k("place_id"))} />
        </div>
      </div>
    );
  };

  const sameTwice = s.step === 2 && s.a.nick.trim() && s.a.nick.trim().toLowerCase() === s.b.nick.trim().toLowerCase() && s.a.dob && s.a.dob === s.b.dob;
  const computing = s.phase === "computing";
  const formish = s.phase === "form" || s.phase === "offline";
  const who = s.step === 1 ? "You" : RELS[s.rel].them;
  const stepHead = (
    <div>
      <div className="ck-stephead">
        <h3 data-step-heading tabIndex={-1} className="ck-heading" aria-live="polite" aria-label={`Step ${s.step} of 2: ${who}`}>
          Step {s.step}/2 <span>·</span> {who}
        </h3>
        {s.step === 2 && formish && <button type="button" className="ck-back" onClick={back}>← Edit you</button>}
      </div>
      <div className="ck-progress" aria-hidden="true"><i style={{ ["--p" as string]: s.step === 1 ? "0.5" : "1" }} /><b /></div>
    </div>
  );

  const btnLabel = s.step === 1 ? "Next — about them →" : "Reveal our score →";

  let body: ReactNode;
  if (s.phase === "done") {
    body = <DoneView s={s} onNew={() => { resetFlowForNewCheck(); focusHeading(); }} />;
  } else if (s.phase === "error") {
    body = (
      <div className="ck-compute ck-fade" role="alert">
        <div className="ck-stephead"><h3 className="ck-heading">Compute halted</h3></div>
        <ComputeLog lines={s.log} title={`COMPUTE LOG · ${s.a.nick.trim().toUpperCase() || "A"} × ${s.b.nick.trim().toUpperCase() || "B"}`} />
        <p className="ck-errline">ERR {s.errorMsg ?? "The stars timed out. Your details are still here."}</p>
        <div className="ck-actions">
          <Button variant="primary" size="M" block iconRight="refresh" onClick={() => void submitCheck(router)}>Retry</Button>
          <Button variant="tertiary" onClick={() => setFlow({ phase: "form", log: [] })}>Edit details</Button>
        </div>
      </div>
    );
  } else if (computing && s.stage === 2) {
    body = (
      <div className="ck-compute ck-fade" style={{ minHeight: lastH.current ? Math.min(lastH.current, 460) : undefined }} aria-busy="true">
        <div className="ck-stephead">
          <h3 className="ck-heading"><span className="ck-live" aria-hidden="true" />Computing</h3>
          <Elapsed t0={s.t0} />
        </div>
        <ComputeLog lines={s.log} title={`COMPUTE LOG · ${s.a.nick.trim().toUpperCase()} × ${s.b.nick.trim().toUpperCase()}`} />
        {s.slow && <p className="ck-legal" aria-live="polite">Taking longer than usual — still on it</p>}
        <div className="ck-sealprev" aria-hidden={!s.log.some((l) => l.k === "ASHTAKOOTA" && l.status === "ok")}>
          {s.log.some((l) => l.k === "ASHTAKOOTA" && l.status === "ok") && <>
            <SealedScore sealed size="L" />
            <p className="ck-legal" style={{ margin: 0, textAlign: "right" }}>Opening the result<span className="ck-dots" /></p>
          </>}
        </div>
      </div>
    );
  } else {
    body = (
      <div className="ck-steps" onKeyDown={onKeyDown}>
        {s.step === 1 ? (
          <div key="s1" data-step="1" data-dir={s.dir} className="ck-step">
            {hero && desk && lastCheck && !s.started && (
              <p className="ck-legal">
                Welcome back. Start a new check <a className="ck-link" href={`/check/${lastCheck.id}`}>or open your last one</a>
              </p>
            )}
            {relRow}
            {stepHead}
            {person("a")}
          </div>
        ) : (
          <div key="s2" data-step="2" data-dir={s.dir} className="ck-step">
            {stepHead}
            {person("b")}
            {sameTwice && <p className="ck-same">Dating yourself? Respect.</p>}
            <Toggle checked={s.hideNames} onChange={(v) => setFlow({ hideNames: v })} label="Hide names on share cards" description="Cards read Person A × Person B" />
          </div>
        )}
      </div>
    );
  }

  const showBtn = formish || (computing && s.stage < 2);
  return (
    <div ref={rootRef} className={`ck-sheet${hero ? " ck-sheet--hero" : ""}`} data-checkflow={variant}>
      <div className="ck-strip">
        <h2 className="m-0" style={{ font: "inherit", letterSpacing: "inherit" }}>{hero ? "Check your match" : "Form · Kundli match"}</h2>
        <span>{computing ? "Engine · Swiss Ephemeris" : s.phase === "done" ? "Result ready" : "No login · No card"}</span>
      </div>
      <div ref={bodyRef} className="ck-sheet__body">{body}</div>
      {showBtn && (
        <div className="ck-sheet__foot">
          {s.phase === "offline" && <p className="ck-legal" role="status" style={{ color: "var(--warn)" }}>OFFLINE · we&apos;ll check as soon as you&apos;re back</p>}
          <Button ref={btnRef} variant="primary" size={hero ? "M" : "L"} block loading={computing && s.stage >= 1} loadingLabel="Reading the stars…"
            onClick={() => next(false)}>{btnLabel}</Button>
          {s.step === 2 ? (
            <p className="ck-legal" data-consent-line>
              {CONSENT_LINE} ·{" "}
              <a href="/privacy" onClick={(e) => { e.preventDefault(); setPrivacyOpen(true); }}>Privacy</a>
            </p>
          ) : (
            <p className="ck-legal">No login · No card · Result in 30 sec · Auto-deleted in 30 days</p>
          )}
          {hero && <WeekCounter />}
        </div>
      )}

      <BottomSheet open={moreOpen} onClose={() => setMoreOpen(false)} title="Who are we checking?">
        <ul className="ck-menu">
          {ALL.filter((r) => !main.includes(r)).map((r) => (
            <li key={r}>
              <button type="button" aria-pressed={s.rel === r} onClick={() => { relChange(r); setMoreOpen(false); }}>
                <span>{RELS[r].label}</span>{s.rel === r && <span aria-hidden="true">■</span>}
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
          <a href="/privacy" className="ck-link font-semibold">Read the full privacy policy</a>
        </div>
      </BottomSheet>

      {variant === "inline" && <FlowStickyBar next={next} open={open} twinRef={btnRef} showTwin={showBtn} />}
      {hero && <FlowHeaderCta rootRef={rootRef} open={open} lastCheck={lastCheck} />}
      {hero && (
        <ExitIntent enabled={s.started && (s.phase === "form" || s.phase === "offline" || s.phase === "error")}
          title="Leaving already? Your result is one click away." primary="Finish my check" onPrimary={open} secondary="Not now" />
      )}
    </div>
  );
}

function DoneView({ s, onNew }: { s: FlowState; onNew: () => void }) {
  const sum = s.resultSummary;
  return (
    <div className="ck-done ck-fade">
      <p className="ck-lbl"><b>Your result is ready</b>{s.resultId ? <> · Check № {s.resultId.toUpperCase()}</> : null}</p>
      {sum && <p className="ck-done__names">{sum.names[0]} <span style={{ color: "var(--ink-3)" }}>×</span> {sum.names[1]}</p>}
      <SealedScore sealed size="L" />
      <div className="ck-actions">
        <Button variant="primary" size="M" block href={`/check/${s.resultId}`}>See my result →</Button>
        <Button variant="tertiary" onClick={onNew}>Start a new check</Button>
      </div>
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
    <p className="ck-legal">
      {n !== null && n >= 1000
        ? <><b className="ck-mono" style={{ color: "var(--ink)", fontWeight: 500 }}>{n.toLocaleString("en-IN")}</b> kundlis checked this week</>
        : "Computed with Swiss Ephemeris · Lahiri ayanamsa"}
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
    else if (!valid) helper = "Some details are missing";
    else if (s.step === 2) helper = `${CONSENT_LINE}.`;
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
