"use client";
/**
 * Birth time (PRD 01 §3.5.2, AC-17; PRD 02 §5.6). Collapsed by default as a tertiary link
 * "Add birth time (sharper score)" — the default is "Not sure" (value null) and never blocks.
 * Expanded: HH and MM numeric segments + AM/PM segmented (48px). AM/PM is required only once a time is typed.
 * value/onChange use 24h "HH:MM" or null.
 */
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { describedBy, Field, StatusIcon } from "./Field";
import { Icon } from "./Icon";
import { Segmented } from "./Chips";

export type TimeInputProps = {
  value: string | null;
  onChange: (v: string | null) => void;
  label?: ReactNode;
  id?: string;
  /** Start expanded (desktop row layout). */
  defaultOpen?: boolean;
  error?: ReactNode;
  className?: string;
};

export const TIME_HELPER = "Time sharpens 2 of 8 kootas. Skip it if you don't know.";
type Period = "AM" | "PM";

function from24(v: string | null): { h: string; m: string; p: Period | null } {
  const r = v ? /^(\d{2}):(\d{2})$/.exec(v) : null;
  if (!r) return { h: "", m: "", p: null };
  const H = +r[1];
  return { h: String(H % 12 === 0 ? 12 : H % 12), m: r[2], p: H >= 12 ? "PM" : "AM" };
}
function to24(h: string, m: string, p: Period | null): string | null {
  if (!h || !m || !p) return null;
  const hh = +h, mm = +m;
  if (hh < 1 || hh > 12 || mm < 0 || mm > 59) return null;
  const H = (hh % 12) + (p === "PM" ? 12 : 0);
  return `${String(H).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}
function check(h: string, m: string, p: Period | null): string | null {
  if (!h && !m) return null;
  if (h && (+h < 1 || +h > 12)) return "Hours go from 1 to 12.";
  if (m && +m > 59) return "Minutes go from 00 to 59.";
  if (!h || !m) return "Add both hours and minutes, or skip it.";
  if (!p) return "Pick AM or PM.";
  return null;
}

export function TimeInput({ value, onChange, label = "Birth time", id: idProp, defaultOpen = false, error: extError, className }: TimeInputProps) {
  const auto = useId();
  const id = idProp ?? `tm${auto.replace(/[^a-zA-Z0-9]/g, "")}`;
  const [open, setOpen] = useState(defaultOpen || value !== null);
  const [st, setSt] = useState(() => from24(value));
  const [err, setErr] = useState<string | null>(null);
  const [live, setLive] = useState(false);
  const hRef = useRef<HTMLInputElement>(null), mRef = useRef<HTMLInputElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const groupRef = useRef<HTMLDivElement>(null);
  const last = useRef(value);
  const stRef = useRef(st);

  useEffect(() => {
    if (value === last.current) return;
    last.current = value;
    const s = from24(value);
    stRef.current = s; setSt(s); setErr(null);
    if (value) setOpen(true);
  }, [value]);

  function commit(next: typeof st, final: boolean) {
    stRef.current = next; setSt(next);
    const e = check(next.h, next.m, next.p);
    if (final || live) { setErr(e); if (e) setLive(true); }
    const v = to24(next.h, next.m, next.p);
    if (v !== last.current) { last.current = v; onChange(v); }
  }

  function onHour(raw: string) {
    let v = raw.replace(/\D/g, "").slice(0, 2);
    let adv = v.length === 2;
    if (v.length === 1 && +v >= 2) { adv = true; }
    if (v === "00") v = "12";
    commit({ ...stRef.current, h: v }, false);
    if (adv) { mRef.current?.focus(); mRef.current?.select(); }
  }
  function onMin(raw: string) {
    const v = raw.replace(/\D/g, "").slice(0, 2);
    commit({ ...stRef.current, m: v }, false);
    if (v.length === 2) groupRef.current?.querySelector<HTMLButtonElement>('[role="radio"][tabindex="0"]')?.focus();
  }
  function onMinKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && e.currentTarget.value === "") { e.preventDefault(); hRef.current?.focus(); }
  }
  function onGroupBlur() {
    requestAnimationFrame(() => {
      if (groupRef.current?.contains(document.activeElement)) return;
      const s = stRef.current;
      const m = s.m.length === 1 ? `0${s.m}` : s.m;
      commit({ ...s, m }, true);
    });
  }
  function skip() {
    commit({ h: "", m: "", p: null }, false);
    setErr(null); setLive(false); setOpen(false);
    requestAnimationFrame(() => toggleRef.current?.focus());
  }

  if (!open) {
    return (
      <div className={`ds-time-collapsed${className ? ` ${className}` : ""}`}>
        <button ref={toggleRef} type="button" className="ds-btn ds-btn--tertiary" aria-expanded={false} aria-controls={`${id}-panel`}
          onClick={() => { setOpen(true); requestAnimationFrame(() => hRef.current?.focus()); }}>
          <span className="ds-btn__inner">
            <Icon name="clock" size={18} className="ds-btn__icon" />
            <span className="ds-btn__label">Add birth time <span className="ds-muted-inline">(sharper score)</span></span>
          </span>
        </button>
      </div>
    );
  }

  const shown = err ?? extError ?? null;
  const valid = !shown && to24(st.h, st.m, st.p) !== null;
  return (
    <Field id={id} group label={label} helper={TIME_HELPER} error={shown} className={className}
      aside={<button type="button" className="ds-link-sm" onClick={skip}>Not sure? Skip</button>}>
      <div ref={groupRef} id={`${id}-panel`} role="group" aria-labelledby={`${id}-label`} className="ds-control ds-segs ds-segs--time" onBlur={onGroupBlur}>
        <span className="ds-seg">
          <input ref={hRef} id={id} className="ds-input ds-input--seg" type="text" inputMode="numeric" pattern="[0-9]*" maxLength={2}
            autoComplete="off" enterKeyHint="next" placeholder="HH" aria-label="Hour"
            aria-invalid={shown ? true : undefined} aria-describedby={describedBy(id, { error: shown, helper: TIME_HELPER })}
            value={st.h} onChange={(e) => onHour(e.target.value)} onFocus={(e) => e.currentTarget.select()} />
          <span className="ds-seg__sep" aria-hidden="true">:</span>
        </span>
        <span className="ds-seg">
          <input ref={mRef} className="ds-input ds-input--seg" type="text" inputMode="numeric" pattern="[0-9]*" maxLength={2}
            autoComplete="off" enterKeyHint="next" placeholder="MM" aria-label="Minutes"
            aria-invalid={shown ? true : undefined} aria-describedby={describedBy(id, { error: shown, helper: TIME_HELPER })}
            value={st.m} onChange={(e) => onMin(e.target.value)} onKeyDown={onMinKey} onFocus={(e) => e.currentTarget.select()} />
        </span>
        <Segmented<Period> label="AM or PM" className="ds-ampm" value={st.p}
          options={[{ value: "AM", label: "AM" }, { value: "PM", label: "PM" }]}
          onChange={(p) => commit({ ...stRef.current, p }, false)} />
        <StatusIcon valid={valid} invalid={!!shown} />
      </div>
    </Field>
  );
}

export default TimeInput;
