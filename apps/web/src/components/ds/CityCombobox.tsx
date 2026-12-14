"use client";
/**
 * Birth city combobox (PRD 01 §3.5.2, §5.4, §5.5, §6.5, AC-18/19; PRD 02 §5.5).
 * WAI-ARIA combobox + listbox: aria-expanded / aria-controls / aria-activedescendant, ↑ ↓ Enter Esc.
 * Empty focus → 8 popular Indian cities (instant, no fetch). 2+ characters → matches from /cities.json
 * (lazy, ~110 KB gzip, cached) incl. old names (Bangalore, Bombay, Calcutta, Madras, Gurgaon …). 48px rows.
 * Must pick from the list: typing without picking shows "Pick a city from the list so we get the coordinates right."
 * ids are GeoNames ids == the engine's place_id. Rows carry lat/lon (3 dp); options read `Jaipur, RJ · 26.92°N 75.79°E`
 * (design v3 §5) and the picked City includes the coords (for the compute log).
 */
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode, type Ref } from "react";
import { describedBy, Field, StatusIcon } from "./Field";

export type City = { id: number; label: string; lat?: number; lon?: number };
type Row = [number, string, string, number?, number?];

export const CITY_ERROR = "Pick a city from the list so we get the coordinates right.";
export const CITY_HINT = "Can't find it? Pick the nearest big city — it changes the score by less than 1 point in most cases.";

/** The 8 most-picked cities (same ids/labels as /cities.json rows 0–7), so the empty state needs no fetch. */
export const POPULAR_CITIES: City[] = [
  { id: 1275339, label: "Mumbai, Maharashtra", lat: 19.073, lon: 72.883 },
  { id: 1273294, label: "Delhi, India", lat: 28.652, lon: 77.231 },
  { id: 1277333, label: "Bengaluru, Karnataka", lat: 12.972, lon: 77.594 },
  { id: 1269843, label: "Hyderabad, Telangana", lat: 17.384, lon: 78.456 },
  { id: 1264527, label: "Chennai, Tamil Nadu", lat: 13.088, lon: 80.278 },
  { id: 1275004, label: "Kolkata, West Bengal", lat: 22.563, lon: 88.363 },
  { id: 1259229, label: "Pune, Maharashtra", lat: 18.52, lon: 73.855 },
  { id: 1279233, label: "Ahmedabad, Gujarat", lat: 23.026, lon: 72.587 },
];

/** Indian state / UT short codes for the option rows ("Jaipur, RJ"). Other regions show as written. */
const STATE_CODE: Record<string, string> = {
  "Andaman and Nicobar": "AN", "Andhra Pradesh": "AP", "Arunachal Pradesh": "AR", Assam: "AS", Bihar: "BR", Chandigarh: "CH",
  Chhattisgarh: "CG", "Dadra and Nagar Haveli and Daman and Diu": "DH", Delhi: "DL", Goa: "GA", Gujarat: "GJ", Haryana: "HR",
  "Himachal Pradesh": "HP", "Jammu and Kashmir": "JK", Jharkhand: "JH", Karnataka: "KA", Kerala: "KL", Ladakh: "LA",
  Lakshadweep: "LD", "Madhya Pradesh": "MP", Maharashtra: "MH", Manipur: "MN", Meghalaya: "ML", Mizoram: "MZ", Nagaland: "NL",
  Odisha: "OD", Puducherry: "PY", Punjab: "PB", Rajasthan: "RJ", Sikkim: "SK", "Tamil Nadu": "TN", Telangana: "TG",
  Tripura: "TR", "Uttar Pradesh": "UP", Uttarakhand: "UK", "West Bengal": "WB", India: "IN",
};
const shortRegion = (r: string) => STATE_CODE[r] ?? r;
/** "26.92°N 75.79°E" */
export function formatCoords(lat?: number, lon?: number): string {
  if (lat == null || lon == null) return "";
  return `${Math.abs(lat).toFixed(2)}°${lat >= 0 ? "N" : "S"} ${Math.abs(lon).toFixed(2)}°${lon >= 0 ? "E" : "W"}`;
}

let rowsPromise: Promise<Row[]> | null = null;
export function loadCities(): Promise<Row[]> {
  rowsPromise ??= fetch("/cities.json", { cache: "force-cache" }).then((r) => {
    if (!r.ok) throw new Error(String(r.status));
    return r.json() as Promise<Row[]>;
  }).catch((e) => { rowsPromise = null; throw e; });
  return rowsPromise;
}

const fold = (s: string) => s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();

/** Rank: big Indian cities (top 60 by population) first whenever they match at all — "banga" means Bengaluru —
 *  then exact name, name prefix, alternate/old name; ties keep the population order of cities.json. */
export function searchCities(rows: Row[], q: string, limit = 8): City[] {
  const query = fold(q);
  if (query.length < 2) return [];
  const hits: { c: City; k: number }[] = [];
  for (let i = 0; i < rows.length; i++) {
    const [id, label, key] = rows[i];
    if (!` ${key}`.includes(` ${query}`)) continue;
    const name = fold(label.split(",")[0]);
    const tier = name === query ? 0 : name.startsWith(query) ? 1 : 2;
    hits.push({ c: { id, label, lat: rows[i][3], lon: rows[i][4] }, k: (i < 60 ? 0 : 10) + tier + i / 1e6 });
    if (hits.length > 400) break;
  }
  return hits.sort((a, b) => a.k - b.k).slice(0, limit).map((h) => h.c);
}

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

  // Sync the box with a new selected value during render (React's "adjust state on prop change" pattern).
  const [prevValue, setPrevValue] = useState(value);
  if (value !== prevValue) { setPrevValue(value); setText(value?.label ?? ""); if (value) setErr(null); }
  useEffect(() => { onErrorChange?.(err); }, [err, onErrorChange]);

  const typed = fold(text).length >= 2 && text !== value?.label;
  const results: City[] = useMemo(() => (typed ? (rows ? searchCities(rows, text) : []) : POPULAR_CITIES), [typed, rows, text]);
  const loading = typed && !rows && !failed;

  function ensureData() {
    if (rows) return;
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
        <div className={`ds-combo__pop${expanded ? " is-open" : ""}`} hidden={!expanded}>
          <p className="ds-combo__head" aria-hidden="true"><span>{typed ? "Matches" : "Popular cities"}</span><span>Lat · Lon</span></p>
          <ul ref={listRef} id={listId} role="listbox" tabIndex={-1} aria-label={typed ? "Matching cities" : "Popular cities"} className="ds-combo__list">
            {results.map((c, i) => {
              const [city, ...rest] = c.label.split(", ");
              const region = rest.join(", ");
              const geo = formatCoords(c.lat, c.lon);
              return (
                <li key={c.id} id={`${id}-opt-${i}`} role="option" aria-selected={i === active} aria-label={geo ? `${c.label}, ${geo}` : c.label}
                  className={`ds-combo__opt${i === active ? " is-active" : ""}`}
                  onMouseDown={(e) => e.preventDefault()} onClick={() => pick(c)} onMouseMove={() => active !== i && setActive(i)}>
                  <span className="ds-combo__name">{city}{region && <span className="ds-combo__region">, {shortRegion(region)}</span>}</span>
                  {geo && <span className="ds-combo__geo">{geo}</span>}
                </li>
              );
            })}
          </ul>
          {typed && !loading && results.length === 0 && (
            <p className="ds-combo__empty">{failed ? "Couldn't load the city list. Check your connection and try again." : `No match for “${text.trim()}”. ${CITY_HINT}`}</p>
          )}
          {loading && <p className="ds-combo__empty" aria-live="polite">Looking up cities…</p>}
        </div>
      </div>
    </Field>
  );
}

export default CityCombobox;
