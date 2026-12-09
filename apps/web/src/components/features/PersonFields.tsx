"use client";

import { useEffect, useRef, useState } from "react";

export type P = { nick: string; birth_date: string; birth_time: string; noTime: boolean; place: { id: number; label: string } | null };
export const emptyP = (): P => ({ nick: "", birth_date: "", birth_time: "", noTime: false, place: null });
export const okP = (p: P) => !!(p.nick.trim() && p.birth_date && p.place && (p.noTime || p.birth_time));
export const toBody = (p: P) => ({ nick: p.nick.trim(), birth_date: p.birth_date, birth_time: p.noTime ? null : p.birth_time, place_id: p.place!.id });

function PlaceInput({ value, onChange }: { value: P["place"]; onChange: (p: P["place"]) => void }) {
  const [q, setQ] = useState(value?.label ?? "");
  const [opts, setOpts] = useState<{ id: number; label: string }[]>([]);
  const [open, setOpen] = useState(false);
  const t = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    if (value && q === value.label) return;
    clearTimeout(t.current);
    if (q.trim().length < 2) { setOpts([]); return; }
    t.current = setTimeout(async () => {
      const r = await fetch(`/api/places?q=${encodeURIComponent(q)}`);
      if (r.ok) { setOpts(await r.json()); setOpen(true); }
    }, 180);
  }, [q, value]);
  return (
    <div className="relative">
      <input className="field" placeholder="Birth city (e.g. Bengaluru)" value={q} autoComplete="off"
        onChange={(e) => { setQ(e.target.value); onChange(null); }} onFocus={() => opts.length && setOpen(true)} />
      {open && opts.length > 0 && !value && (
        <ul className="absolute z-20 mt-2 w-full overflow-hidden rounded-2xl border border-white/15 bg-plum shadow-2xl">
          {opts.map((o) => (
            <li key={o.id}>
              <button type="button" className="w-full px-4 py-3 text-left hover:bg-white/10"
                onClick={() => { onChange(o); setQ(o.label); setOpen(false); }}>{o.label}</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function PersonFields({ title, p, set, nickPh }: { title: string; p: P; set: (p: P) => void; nickPh: string }) {
  return (
    <div className="card relative space-y-3 p-4 focus-within:z-30">
      <div className="text-sm font-semibold uppercase tracking-widest text-haldi">{title}</div>
      <input className="field" placeholder={nickPh} maxLength={24} value={p.nick} onChange={(e) => set({ ...p, nick: e.target.value })} />
      <label className="block text-xs text-cream/60">Date of birth</label>
      <input className="field" type="date" min="1940-01-01" value={p.birth_date}
        onChange={(e) => set({ ...p, birth_date: e.target.value })} />
      <div className="flex items-center gap-3">
        <input className="field" type="time" disabled={p.noTime} value={p.birth_time} onChange={(e) => set({ ...p, birth_time: e.target.value })} />
        <label className="flex shrink-0 items-center gap-2 text-sm text-cream/80">
          <input type="checkbox" checked={p.noTime} onChange={(e) => set({ ...p, noTime: e.target.checked, birth_time: "" })} />
          Don&apos;t know
        </label>
      </div>
      <PlaceInput value={p.place} onChange={(place) => set({ ...p, place })} />
      <p className="text-xs text-cream/50">Nicknames only. Birth details auto-delete in 30 days.</p>
    </div>
  );
}

export function Consent({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children?: React.ReactNode }) {
  return (
    <label className="flex items-start gap-3 text-sm text-cream/80">
      <input type="checkbox" className="mt-1" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>I&apos;m 18+{children}. Details auto-delete in 30 days. <a className="underline" href="/privacy">Privacy</a></span>
    </label>
  );
}
