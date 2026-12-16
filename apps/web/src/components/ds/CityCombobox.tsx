"use client";
/**
 * Birth city combobox (PRD 01 §3.5.2, §5.4, §5.5, §6.5, AC-18/19; PRD 02 §5.5).
 * WAI-ARIA combobox + listbox: aria-expanded / aria-controls / aria-activedescendant, ↑ ↓ Enter Esc.
 * Empty focus → 8 popular Indian cities (instant, no fetch). 2+ characters → matches from /cities.json
 * (lazy, ~110 KB gzip, cached) incl. old names (Bangalore, Bombay, Calcutta, Madras, Gurgaon …). 48px rows.
 * Must pick from the list: typing without picking shows "Pick a city from the list so we get the coordinates right."
 * ids are GeoNames ids == the engine's place_id.
 */
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode, type Ref } from "react";
import { describedBy, Field, StatusIcon } from "./Field";
import { Icon } from "./Icon";

export type City = { id: number; label: string };
type Row = [number, string, string];

export const CITY_ERROR = "Pick a city from the list so we get the coordinates right.";
export const CITY_HINT = "Can't find it? Pick the nearest big city — it changes the score by less than 1 point in most cases.";

/** The 8 most-picked cities (same ids/labels as /cities.json rows 0–7), so the empty state needs no fetch. */
export const POPULAR_CITIES: City[] = [
  { id: 1275339, label: "Mumbai, Maharashtra" }, { id: 1273294, label: "Delhi, India" },
  { id: 1277333, label: "Bengaluru, Karnataka" }, { id: 1269843, label: "Hyderabad, Telangana" },
  { id: 1264527, label: "Chennai, Tamil Nadu" }, { id: 1275004, label: "Kolkata, West Bengal" },
  { id: 1259229, label: "Pune, Maharashtra" }, { id: 1279233, label: "Ahmedabad, Gujarat" },
];

let rowsPromise: Promise<Row[]> | null = null;
export function loadCities(): Promise<Row[]> {
  rowsPromise ??= fetch("/cities.json", { cache: "force-cache" }).then((r) => {
    if (!r.ok) throw new Error(String(r.status));
    return r.json() as Promise<Row[]>;
  }).catch((e) => { rowsPromise = null; throw e; });
  return rowsPromise;
}

import { fold, searchCities } from "./city-search";
export { searchCities };

export type CityComboboxProps = {
  value: City | null;
  onChange: (city: City | null) => void;
  label?: ReactNode;
  id?: string;
  name?: string;
  placeholder?: string;
  helper?: ReactNode;
  error?: ReactNode;
  onErrorChange?: (e: string | null) => void;
  ref?: Ref<HTMLInputElement>;
  className?: string;
};

export function CityCombobox({ value, onChange, label = "Birth city", id: idProp, name = "birth_city", placeholder = "Start typing your city", helper, error: extError, onErrorChange, ref, className }: CityComboboxProps) {
  const auto = useId();
  const id = idProp ?? `city${auto.replace(/[^a-zA-Z0-9]/g, "")}`;
  const listId = `${id}-list`;
  const [text, setText] = useState(value?.label ?? "");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const popRef = useRef<HTMLDivElement>(null);

  // Sync the box with a new selected value during render (React's "adjust state on prop change" pattern).
  const [prevValue, setPrevValue] = useState(value);
  if (value !== prevValue) { setPrevValue(value); setText(value?.label ?? ""); if (value) setErr(null); }
  useEffect(() => { onErrorChange?.(err); }, [err, onErrorChange]);
  // Load + parse the city list while the person is still typing their name, not on the first keystroke (QA m8).
  useEffect(() => {
    const go = () => loadCities().then(setRows, () => setFailed(true));
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (h: number) => void };
    if (w.requestIdleCallback) { const h = w.requestIdleCallback(go, { timeout: 1500 }); return () => w.cancelIdleCallback?.(h); }
    const t = setTimeout(go, 300); return () => clearTimeout(t);
  }, []);

  const typed = fold(text).length >= 2 && text !== value?.label;
  const local: City[] = useMemo(() => (typed ? (rows ? searchCities(rows, text) : []) : POPULAR_CITIES), [typed, rows, text]);
  // Small towns that aren't in the bundled list: ask the engine's full GeoNames index (debounced).
  const [remote, setRemote] = useState<{ q: string; list: City[] } | null>(null);
  const q3 = typed && fold(text).length >= 3 && (rows || failed) && local.length < 4 ? fold(text) : null;
  useEffect(() => {
    if (!q3) return;
    const ctl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/places?q=${encodeURIComponent(q3)}`, { signal: ctl.signal })
        .then((r) => (r.ok ? r.json() : [])).then((l: City[]) => setRemote({ q: q3, list: Array.isArray(l) ? l : [] })).catch(() => {});
    }, 220);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [q3]);
  const results: City[] = useMemo(() => {
    if (!q3 || remote?.q !== q3) return local;
    const seen = new Set(local.map((c) => c.id));
    return [...local, ...remote.list.filter((c) => !seen.has(c.id))].slice(0, 8);
  }, [local, q3, remote]);
  const loading = typed && ((!rows && !failed) || (!!q3 && remote?.q !== q3 && local.length === 0));

  function ensureData() {
    if (rows || failed) return;
    loadCities().then(setRows, () => setFailed(true));
  }
  function pick(c: City) {
    onChange(c);
    setText(c.label);
    setErr(null);
    setOpen(false);
    setActive(-1);
  }
  function onInput(v: string) {
    setText(v);
    setOpen(true);
    ensureData();
    if (value && v !== value.label) onChange(null);
    setActive(fold(v).length >= 2 ? 0 : -1);
    if (err) setErr(null);
  }
  function onKey(e: KeyboardEvent<HTMLInputElement>) {
    const n = results.length;
    if (e.key === "ArrowDown") { e.preventDefault(); if (!open) { setOpen(true); ensureData(); } setActive((a) => (n ? (a + 1) % n : -1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); if (!open) setOpen(true); setActive((a) => (n ? (a <= 0 ? n - 1 : a - 1) : -1)); }
    else if (e.key === "Enter") { if (open && active >= 0 && results[active]) { e.preventDefault(); pick(results[active]); } }
    else if (e.key === "Escape") { if (open) { e.preventDefault(); setOpen(false); setActive(-1); } }
    else if (e.key === "Home" || e.key === "End") { setActive(-1); }
  }
  function onBlur() {
    setOpen(false);
    setActive(-1);
    if (!value && fold(text).length > 0) {
      // friendly: an exact name match counts as a pick
      // (the list is ranked India-first by population, so "Hyderabad" → Hyderabad, Telangana)
      const q = fold(text);
      const exact = rows && q.length >= 2 ? searchCities(rows, text, 1).filter((c) => fold(c.label.split(",")[0]) === q || fold(c.label) === q) : [];
      if (exact.length) pick(exact[0]);
      else setErr(CITY_ERROR);
    }
  }

  useEffect(() => {
    if (active < 0) return;
    listRef.current?.querySelector<HTMLElement>(`#${CSS.escape(`${id}-opt-${active}`)}`)?.scrollIntoView({ block: "nearest" });
  }, [active, id]);

  const shown = err ?? extError ?? null;
  const expanded = open && (results.length > 0 || typed);
  // Keep the suggestions on screen above the keyboard and any bottom bar (owner, 16 Dec: the list ran under the next
  // button): if there's little room below the box, scroll it up first, then fit the list's height to the space left.
  useLayoutEffect(() => {
    const pop = popRef.current, list = listRef.current;
    if (!expanded || !pop || !list) return;
    const fit = () => {
      const vv = window.visualViewport, bottom = vv ? vv.offsetTop + vv.height : window.innerHeight;
      const bar = [...document.querySelectorAll<HTMLElement>(".ds-sticky")].filter((b) => getComputedStyle(b).visibility === "visible").reduce((m, b) => Math.min(m, b.getBoundingClientRect().top), Infinity);
      const room = Math.min(bottom, bar) - pop.getBoundingClientRect().top - 12;
      const head = pop.offsetHeight - list.offsetHeight;
      list.style.maxHeight = `${Math.max(132, Math.min(288, room - head))}px`;
      return room;
    };
    if (fit() < 200 && inputRef.current) {
      const r = inputRef.current.getBoundingClientRect();
      window.scrollBy({ top: Math.max(0, r.top - 88), behavior: "instant" });
      fit();
    }
    window.visualViewport?.addEventListener("resize", fit);
    return () => window.visualViewport?.removeEventListener("resize", fit);
  }, [expanded, results.length]);
  return (
    <Field id={id} label={label} helper={shown ? CITY_HINT : helper} error={shown} className={className}>
      <div className="ds-control ds-combo">
        <input
          ref={(n) => { inputRef.current = n; if (typeof ref === "function") ref(n); else if (ref) (ref as { current: HTMLInputElement | null }).current = n; }}
          id={id} name={name} type="text" className="ds-input" placeholder={placeholder}
          role="combobox" aria-autocomplete="list" aria-expanded={expanded} aria-controls={listId}
          aria-activedescendant={expanded && active >= 0 ? `${id}-opt-${active}` : undefined}
          aria-invalid={shown ? true : undefined} aria-describedby={describedBy(id, { error: shown, helper: shown ? CITY_HINT : helper })}
          autoComplete="off" autoCapitalize="words" autoCorrect="off" spellCheck={false} enterKeyHint="done"
          data-1p-ignore="" data-lpignore="true"
          value={text}
          onChange={(e) => onInput(e.target.value)}
          onFocus={() => { setOpen(true); ensureData(); }}
          onClick={() => setOpen(true)}
          onKeyDown={onKey}
          onBlur={onBlur}
        />
        <StatusIcon valid={!!value && !shown} invalid={!!shown} />
        <div ref={popRef} className={`ds-combo__pop${expanded ? " is-open" : ""}`} hidden={!expanded}>
          {!typed && <p className="ds-combo__head" aria-hidden="true">Popular cities</p>}
          <ul ref={listRef} id={listId} role="listbox" tabIndex={-1} aria-label={typed ? "Matching cities" : "Popular cities"} className="ds-combo__list">
            {results.map((c, i) => {
              const [city, ...rest] = c.label.split(", ");
              return (
                <li key={c.id} id={`${id}-opt-${i}`} role="option" aria-selected={i === active}
                  className={`ds-combo__opt${i === active ? " is-active" : ""}`}
                  onMouseDown={(e) => e.preventDefault()} onClick={() => pick(c)} onMouseMove={() => active !== i && setActive(i)}>
                  <Icon name="pin" size={18} className="ds-combo__pin" />
                  <span className="ds-combo__city">{city}</span>
                  {rest.length > 0 && <span className="ds-combo__region">, {rest.join(", ")}</span>}
                </li>
              );
            })}
          </ul>
          {typed && !loading && results.length === 0 && (
            <p className="ds-combo__empty">{failed && remote?.q !== q3 ? "Couldn't load the city list. Check your connection and try again." : `No match for “${text.trim()}”. ${CITY_HINT}`}</p>
          )}
          {loading && <p className="ds-combo__empty" aria-live="polite">Looking up cities…</p>}
        </div>
      </div>
    </Field>
  );
}

export default CityCombobox;
