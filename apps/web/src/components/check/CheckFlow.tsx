"use client";
/**
 * "Enter both people" check form, v4 film style (docs/design-v4.md §4.2/4.5). Two steps on one hairline panel:
 * you, then them (who they are + their details). No 18+ checkbox: a notice line instead ("Made for 18+. Nicknames
 * only. Birth details auto-delete in 30 days."); the API accepts and ignores `consent`. Time is optional.
 *   <CheckFlow variant="inline" | "hero-card" />  (same component; both variants share one store)
 * Listens for `aa:open-check` (CTAs elsewhere): scrolls to the form and focuses the first empty field.
 */
import { CosmicLoader } from "@/components/loader/CosmicLoader";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { warm } from "@/lib/warm-client";
import { CityCombobox, DateSegments } from "@/components/ds";
import { BirthTime, CityTz } from "@/components/cosmic/BirthTime";
import { Btn, Caption, Title } from "@/components/film";
import { track } from "@/lib/analytics";
import { PRICE_TEXT } from "@/lib/pricing";
import { COPY, flowStore, personErrors, restoreFlow, setFlow, useFlow, type FieldKey, type FlowState, type Person } from "./flowStore";
import { RELS, type Relationship } from "./lib";
import { resetFlowForNewCheck, submitCheck } from "./submit";
import "./check.css";

const ALL: Relationship[] = ["crush", "partner", "ex", "bestie", "cofounder", "roommate"];
const PROGRESS = ["Placing both Chandras…", "Counting the 36 gunas…", "Writing your receipt…"];
const isShown = (el: HTMLElement | null) => !!el && el.getClientRects().length > 0;
const omit = (o: Partial<Record<FieldKey, string>>, k: FieldKey) => { const n = { ...o }; delete n[k]; return n; };

export function CheckFlow({ variant = "inline" }: { variant?: "inline" | "hero-card" }) {
  const s = useFlow();
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);
  const started = useRef(false);
  const [rm, setRm] = useState(false);

  useEffect(() => { warm("/api/check"); restoreFlow(); setRm(matchMedia("(prefers-reduced-motion: reduce)").matches); }, []);

  const focusFirst = useCallback(() => {
    const root = rootRef.current;
    if (!root || !isShown(root)) return false;
    const inputs = Array.from(root.querySelectorAll<HTMLInputElement>("[data-step] input:not([type=radio]):not([type=checkbox])"));
    (inputs.find((i) => !i.value) ?? inputs[0])?.focus({ preventScroll: true });
    root.scrollIntoView({ behavior: rm ? "auto" : "smooth", block: "start" });
    return true;
  }, [rm]);

  useEffect(() => {
    const on = (e: Event) => {
      const ev = e as Event & { __aaHandled?: boolean };
      if (ev.__aaHandled) return;
      setFlow({ started: true });
      if (focusFirst()) ev.__aaHandled = true;
    };
    window.addEventListener("aa:open-check", on);
    return () => window.removeEventListener("aa:open-check", on);
  }, [focusFirst]);

  const heading = useCallback(() => requestAnimationFrame(() => rootRef.current?.querySelector<HTMLElement>("[data-step-heading]")?.focus({ preventScroll: true })), []);

  const next = useCallback(() => {
    const st = flowStore.get();
    if (st.phase === "computing") return;
    if (st.phase === "done" && st.resultId) { router.push(`/check/${st.resultId}`); return; }
    setFlow({ started: true });
    const side = st.step === 1 ? "a" : "b";
    const errs = personErrors(st[side], side);
    if (Object.keys(errs).length) {
      setFlow((x) => ({ tried: { ...x.tried, [st.step]: true } }));
      for (const k of Object.keys(errs)) track("field_error", { field: k.replace(/^[ab]\./, "").replace("place_id", "city"), side: k.slice(0, 1), error_code: "required" });
      return;
    }
    if (st.step === 1) {
      track("form_step1_complete", { time_known: !!st.a.time });
      setFlow({ step: 2, dir: 1, serverErrors: {} });
      heading();
    } else {
      track("form_step2_complete", { time_known: !!st.b.time });
      void submitCheck(router);
    }
  }, [heading, router]);

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key !== "Enter" || e.defaultPrevented || e.nativeEvent.isComposing) return;
    const t = e.target as HTMLElement;
    if (t.tagName !== "INPUT" || ["checkbox", "radio"].includes((t as HTMLInputElement).type)) return;
    e.preventDefault();
    next();
  }

  function setPerson(side: "a" | "b", patch: Partial<Person>, key: FieldKey) {
    if (!started.current) { started.current = true; track("form_step1_start"); }
    setFlow((x) => ({ [side]: { ...x[side], ...patch }, serverErrors: omit(x.serverErrors, key), started: true }) as Partial<FlowState>);
  }
  const err = (k: FieldKey, missing: boolean, copy: string) => s.serverErrors[k] ?? (s.tried[s.step] && missing ? copy : undefined);

  const person = (side: "a" | "b") => {
    const p = s[side];
    const self = side === "a";
    const k = (f: string) => `${side}.${f}` as FieldKey;
    const nickErr = err(k("nick"), !p.nick.trim(), COPY.nick);
    const id = `${variant}-${side}`;
    return (
      <div className="cf-fields">
        <div className={`f-field${nickErr ? " f-field--error" : ""}`} data-f={k("nick")}>
          <label className="f-cap" htmlFor={`${id}-nick`}>{self ? "Your full name" : "Their full name"}</label>
          <input id={`${id}-nick`} className="f-input" placeholder={self ? "Riya Sharma" : "Arjun Mehta"} maxLength={60} autoCapitalize="words"
            autoComplete={self ? "name" : "off"} enterKeyHint="next" value={p.nick} aria-invalid={!!nickErr || undefined}
            onChange={(e) => setPerson(side, { nick: e.target.value }, k("nick"))} />
          {nickErr && <p className="f-field__msg" role="alert">{nickErr}</p>}
        </div>
        <div data-f={k("dob")}>
          <DateSegments mode={self ? "self" : "other"} name={self ? "self" : "partner"} value={p.dob}
            label={self ? "Your birth date" : "Their birth date"} error={err(k("dob"), !p.dob, COPY.dob)}
            onChange={(iso) => setPerson(side, { dob: iso }, k("dob"))} />
        </div>
        <div data-f={k("place_id")}>
          <CityCombobox value={p.city} name={self ? "birth_city" : "partner_birth_city"} label={self ? "Your birth city" : "Their birth city"}
            error={err(k("place_id"), !p.city, COPY.place)} onChange={(c) => setPerson(side, { city: c }, k("place_id"))} />
          <CityTz cityId={p.city?.id} dob={p.dob} />
        </div>
        <div data-f={k("time")}>
          <BirthTime idPrefix={id} value={p.time ?? ""} unknown={!!p.noTime} label={self ? "Your birth time" : "Their birth time"}
            error={err(k("time"), !p.time && !p.noTime, COPY.time)}
            onChange={(t, u) => setPerson(side, { time: t || null, noTime: u }, k("time"))} />
        </div>
        <button type="button" className="f-reset" onClick={() => setPerson(side, { nick: "", dob: "", time: null, city: null, noTime: false }, k("nick"))}>Clear {self ? "my" : "their"} details</button>
      </div>
    );
  };

  const computing = s.phase === "computing";
  let body;
  if (s.phase === "done" && s.resultId) {
    body = (
      <div className="cf-state">
        <Caption>Your receipt is ready</Caption>
        {s.resultSummary && <Title size="m" as="p">{s.resultSummary.names[0]} <em>×</em> {s.resultSummary.names[1]}</Title>}
        <Btn block glyph="→" onClick={() => router.push(`/check/${s.resultId}`)}>See the receipt</Btn>
        <Btn variant="text" onClick={() => { resetFlowForNewCheck(); heading(); }}>Start a new match</Btn>
      </div>
    );
  } else if (s.phase === "error") {
    body = (
      <div className="cf-state" role="alert">
        <p className="cf-err">{s.errorMsg ?? "The stars timed out. Your details are still here."}</p>
        <Btn block glyph="↻" onClick={() => void submitCheck(router)}>Try again</Btn>
        <Btn variant="text" onClick={() => setFlow({ phase: "form" })}>Edit details</Btn>
      </div>
    );
  } else if (computing && s.stage === 2) {
    body = (
      <div className="cf-state" aria-busy="true">
        <CosmicLoader kind="match" names={[s.a.nick?.trim() || "You", s.b.nick?.trim() || "them"]} note={s.slow ? "Taking longer than usual. Still on it." : undefined} />
      </div>
    );
  } else {
    body = (
      <div onKeyDown={onKeyDown}>
        {s.step === 1 ? (
          <div key="s1" data-step="1" className="cf-step f-in">
            <div className="cf-head">
              <Caption tone="bright" as="h3"><span data-step-heading tabIndex={-1}>1 of 2 · You</span></Caption>
            </div>
            {person("a")}
          </div>
        ) : (
          <div key="s2" data-step="2" className="cf-step f-in">
            <div className="cf-head">
              <Caption tone="bright" as="h3"><span data-step-heading tabIndex={-1}>2 of 2 · Them</span></Caption>
              <Btn variant="text" onClick={() => { setFlow({ step: 1, dir: -1 }); heading(); }}>Edit you</Btn>
            </div>
            <fieldset className="cf-rel">
              <legend className="f-cap">Who are they?</legend>
              <div className="cf-rel__row">
                {ALL.map((r) => (
                  <label key={r} className={`cf-chip${s.rel === r ? " is-on" : ""}`}>
                    <input type="radio" name={`${variant}-rel`} value={r} checked={s.rel === r}
                      onChange={() => { setFlow({ rel: r, started: true }); track("relationship_select", { type: r }); }} />
                    {RELS[r].label}
                  </label>
                ))}
              </div>
            </fieldset>
            {person("b")}
            <label className="cf-hide">
              <input type="checkbox" checked={s.hideNames} onChange={(e) => setFlow({ hideNames: e.target.checked })} />
              <span>Hide names on share cards (Person A × Person B)</span>
            </label>
          </div>
        )}
      </div>
    );
  }

  const showBtn = s.phase === "form" || s.phase === "offline" || (computing && s.stage < 2);
  return (
    <div ref={rootRef} className={`cf f-panel${variant === "hero-card" ? " cf--hero" : ""}`} data-checkflow={variant}>
      {body}
      {showBtn && (
        <div className="cf-foot">
          {s.phase === "offline" && <p className="f-field__hint" role="status">You&apos;re offline. We&apos;ll check as soon as you&apos;re back.</p>}
          <Btn block glyph="→" busy={computing} onClick={() => next()}>{s.step === 1 ? "Next: about them" : "Make our receipt"}</Btn>
          <p className="cf-notice">Free to start · full match {PRICE_TEXT.match} opens for both · details deleted in 30 days · <a href="/privacy">Privacy</a></p>
        </div>
      )}
    </div>
  );
}

export default CheckFlow;
