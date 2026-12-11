"use client";
/**
 * Date of birth as DD / MM / YYYY numeric segments (PRD 01 §3.5.2, §5.4, AC-13..16; PRD 02 §5.6/§5.7).
 * - inputmode numeric, digits only, auto-advance after 2/2/4, Backspace in an empty segment moves back,
 *   a lone day 4–9 or month 2–9 is padded and advances, paste "12/05/1998" fills all three.
 * - mode "self": autocomplete bday-day/month/year, year 1940 … (current − 18), 18+ check.
 *   mode "other": autocomplete off + unique names (never autofilled from the user's profile), 1900 … today.
 * - Validates on group blur and on year completion; after an error, on every keystroke.
 * onChange emits "YYYY-MM-DD" for a real calendar date (leap years included), else "".
 */
import { useEffect, useId, useRef, useState, type ClipboardEvent, type KeyboardEvent, type ReactNode, type Ref } from "react";
import { describedBy, Field, StatusIcon } from "./Field";

export type DateSegmentsProps = {
  value: string;
  onChange: (iso: string) => void;
  mode: "self" | "other";
  label?: ReactNode;
  helper?: ReactNode;
  /** External error (e.g. required on submit). Internal validation errors take precedence while editing. */
  error?: ReactNode;
  /** Called with the current internal error message (or null) whenever it changes. */
  onErrorChange?: (error: string | null) => void;
  id?: string;
  /** Name prefix for mode "other" (default "partner" → partner_dob_day …). */
  name?: string;
  /** Ref to the day input (focus target). */
  ref?: Ref<HTMLInputElement>;
  className?: string;
};

const daysIn = (m: number, y: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();
const pad = (n: number, l = 2) => String(n).padStart(l, "0");

export function checkDate(d: string, m: string, y: string, mode: "self" | "other", final: boolean): { iso: string; error: string | null } {
  if (!d && !m && !y) return { iso: "", error: null };
  const complete = d.length >= 1 && m.length >= 1 && y.length === 4;
  if (!complete) return { iso: "", error: final ? "Enter the full date: DD / MM / YYYY." : null };
  const dd = +d, mm = +m, yy = +y;
  if (mm < 1 || mm > 12) return { iso: "", error: "Months go from 01 to 12." };
  if (dd < 1 || dd > daysIn(mm, yy)) return { iso: "", error: "That date doesn't exist — check the month." };
  const now = new Date();
  const iso = `${yy}-${pad(mm)}-${pad(dd)}`;
  if (mode === "self") {
    if (yy < 1940) return { iso: "", error: "Pick a year from 1940 on." };
    const adult = new Date(now.getFullYear() - 18, now.getMonth(), now.getDate());
    if (new Date(yy, mm - 1, dd) > adult) return { iso: "", error: "Must be 18+ to use AstroApocalypse." };
  } else {
    if (yy < 1900) return { iso: "", error: "Pick a year from 1900 on." };
    if (new Date(yy, mm - 1, dd) > now) return { iso: "", error: "That date is in the future." };
  }
  return { iso, error: null };
}

const parseIso = (v: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  return m ? { d: m[3], m: m[2], y: m[1] } : null;
};

export function DateSegments({ value, onChange, mode, label = "Date of birth", helper, error: extError, onErrorChange, id: idProp, name = "partner", ref, className }: DateSegmentsProps) {
  const auto = useId();
  const id = idProp ?? `dob${auto.replace(/[^a-zA-Z0-9]/g, "")}`;
  const init = parseIso(value);
  const [seg, setSeg] = useState({ d: init?.d ?? "", m: init?.m ?? "", y: init?.y ?? "" });
  const [err, setErr] = useState<string | null>(null);
  const [live, setLive] = useState(false); // re-validate on each keystroke after the first error
  const [ok, setOk] = useState(false); // a valid date is in the segments (never computed during render: no Date() in prerender)
  const segRef = useRef(seg);
  const refs = [useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null)];
  const groupRef = useRef<HTMLDivElement>(null);
  const lastEmitted = useRef(value);

  // external value → segments (restore from storage, reset)
  useEffect(() => {
    if (value === lastEmitted.current) return;
    lastEmitted.current = value;
    const p = parseIso(value);
    const next = p ?? { d: "", m: "", y: "" };
    segRef.current = next;
    setSeg(next);
    setErr(null);
    setOk(!!p && checkDate(next.d, next.m, next.y, mode, false).iso !== "");
  }, [value, mode]);

  // a restored initial value shows its tick after mount
  useEffect(() => {
    const s0 = segRef.current;
    if (s0.y) setOk(checkDate(s0.d, s0.m, s0.y, mode, false).iso !== "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { onErrorChange?.(err); }, [err, onErrorChange]);

  function commit(next: typeof seg, final: boolean) {
    segRef.current = next;
    setSeg(next);
    const r = checkDate(next.d, next.m, next.y, mode, final);
    setOk(r.iso !== "");
    if (final || live) { setErr(r.error); if (r.error) setLive(true); }
    if (r.iso !== lastEmitted.current) { lastEmitted.current = r.iso; onChange(r.iso); }
  }

  const keys = ["d", "m", "y"] as const;
  const max = [2, 2, 4];
  function onInput(i: number, raw: string) {
    const digits = raw.replace(/\D/g, "");
    // Several digits arriving at once (autofill, IME, voice, fast insert): spill the overflow into later segments.
    if (digits.length > max[i] && i < 2) {
      const next = { ...seg };
      let rest = digits;
      for (let j = i; j < 3 && rest; j++) { next[keys[j]] = rest.slice(0, max[j]); rest = rest.slice(max[j]); }
      const open = [0, 1, 2].find((j) => j >= i && next[keys[j]].length < max[j]) ?? 2;
      commit(next, next.y.length === 4);
      refs[open].current?.focus();
      return;
    }
    let v = digits.slice(0, max[i]);
    let advance = v.length === max[i];
    if (i === 0 && v.length === 1 && +v >= 4) { v = `0${v}`; advance = true; }
    if (i === 1 && v.length === 1 && +v >= 2) { v = `0${v}`; advance = true; }
    const next = { ...seg, [keys[i]]: v };
    commit(next, i === 2 && v.length === 4);
    if (advance && i < 2) { refs[i + 1].current?.focus(); refs[i + 1].current?.select(); }
  }
  function onKeyDown(i: number, e: KeyboardEvent<HTMLInputElement>) {
    const el = e.currentTarget;
    if (e.key === "Backspace" && el.value === "" && i > 0) { e.preventDefault(); refs[i - 1].current?.focus(); }
    else if (e.key === "ArrowLeft" && el.selectionStart === 0 && el.selectionEnd === 0 && i > 0) { e.preventDefault(); refs[i - 1].current?.focus(); }
    else if (e.key === "ArrowRight" && el.selectionStart === el.value.length && i < 2) { e.preventDefault(); refs[i + 1].current?.focus(); }
    else if ((e.key === "/" || e.key === "-" || e.key === ".") && i < 2) { e.preventDefault(); if (el.value) refs[i + 1].current?.focus(); }
  }
  function onPaste(e: ClipboardEvent<HTMLInputElement>) {
    const t = e.clipboardData.getData("text").trim();
    const m = /^(\d{1,2})\D+(\d{1,2})\D+(\d{4})$/.exec(t) ?? /^(\d{2})(\d{2})(\d{4})$/.exec(t);
    const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t);
    if (!m && !iso) return;
    e.preventDefault();
    const next = iso ? { d: iso[3], m: iso[2], y: iso[1] } : { d: pad(+m![1]), m: pad(+m![2]), y: m![3] };
    commit(next, true);
    refs[2].current?.focus();
  }
  function onGroupBlur() {
    // validate once focus has left the whole group
    requestAnimationFrame(() => {
      if (groupRef.current?.contains(document.activeElement)) return;
      commit(segRef.current, true);
    });
  }

  const shown = err ?? extError ?? null;
  const valid = !shown && ok;
  const self = mode === "self";
  const ac = ["bday-day", "bday-month", "bday-year"];
  const label3 = ["Day", "Month", "Year"];
  const ph = ["DD", "MM", "YYYY"];
  return (
    <Field id={id} group label={label} helper={helper} error={shown} className={className}>
      <div ref={groupRef} role="group" aria-labelledby={`${id}-label`} className="ds-control ds-segs ds-segs--date" onBlur={onGroupBlur}>
        {keys.map((k, i) => (
          <span key={k} className={`ds-seg ds-seg--${k}`}>
            <input
              ref={i === 0 ? mergeRefs(refs[0], ref) : refs[i]}
              id={i === 0 ? id : `${id}-${k}`}
              className="ds-input ds-input--seg"
              type="text" inputMode="numeric" pattern="[0-9]*" enterKeyHint="next"
              autoComplete={self ? ac[i] : "off"}
              name={self ? ac[i] : `${name}_dob_${["day", "month", "year"][i]}`}
              placeholder={ph[i]} aria-label={label3[i]}
              aria-invalid={shown ? true : undefined}
              aria-describedby={describedBy(id, { error: shown, helper })}
              value={seg[k]}
              onChange={(e) => onInput(i, e.target.value)}
              onKeyDown={(e) => onKeyDown(i, e)}
              onPaste={onPaste}
              onFocus={(e) => e.currentTarget.select()}
              {...(self ? {} : { "data-1p-ignore": "", "data-lpignore": "true" })}
            />
            {i < 2 && <span className="ds-seg__sep" aria-hidden="true">/</span>}
          </span>
        ))}
        <StatusIcon valid={valid} invalid={!!shown} />
      </div>
    </Field>
  );
}

export function mergeRefs<T>(...refs: (Ref<T> | undefined)[]) {
  return (node: T | null) => {
    for (const r of refs) {
      if (!r) continue;
      if (typeof r === "function") r(node);
      else (r as { current: T | null }).current = node;
    }
  };
}

export default DateSegments;
