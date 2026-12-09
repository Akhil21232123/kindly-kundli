"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { track } from "./track";
import { queueReveal } from "./ux/StarReveal";

const MODES = [
  { id: "partner", label: "Partner", emoji: "💞" },
  { id: "crush", label: "Crush", emoji: "🫣" },
  { id: "ex", label: "Ex", emoji: "🥀" },
  { id: "friend", label: "Bestie", emoji: "👯" },
  { id: "cofounder", label: "Cofounder", emoji: "🚀" },
  { id: "roommate", label: "Roommate", emoji: "🛏️" },
] as const;

type P = { nick: string; birth_date: string; birth_time: string; noTime: boolean; place: { id: number; label: string } | null };
const empty = (): P => ({ nick: "", birth_date: "", birth_time: "", noTime: false, place: null });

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
      <input className="field" placeholder="Birth city (e.g. Bengaluru)" aria-label="Birth city" role="combobox" aria-expanded={open && opts.length > 0 && !value} aria-autocomplete="list" value={q} autoComplete="off"
        onChange={(e) => { setQ(e.target.value); onChange(null); }} onFocus={() => opts.length && setOpen(true)} />
      {open && opts.length > 0 && !value && (
        <ul className="absolute z-20 mt-2 w-full overflow-hidden rounded-2xl border border-white/15 bg-plum shadow-2xl">
          {opts.map((o) => (
            <li key={o.id}>
              <button type="button" className="tap w-full px-4 py-3 text-left hover:bg-white/10"
                onClick={() => { onChange(o); setQ(o.label); setOpen(false); }}>{o.label}</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function PersonFields({ title, p, set, nickPh }: { title: string; p: P; set: (p: P) => void; nickPh: string }) {
  return (
    <div className="card relative space-y-3 p-4 focus-within:z-30">
      <div className="text-sm font-semibold uppercase tracking-widest text-haldi">{title}</div>
      <input className="field" aria-label={`${title}: name or nickname`} autoComplete="off" placeholder={nickPh} maxLength={24} value={p.nick} onChange={(e) => set({ ...p, nick: e.target.value })} />
      <label className="block text-xs text-cream/60">Date of birth</label>
      <input className="field" aria-label={`${title}: date of birth`} type="date" min="1940-01-01" value={p.birth_date}
        onChange={(e) => set({ ...p, birth_date: e.target.value })} />
      <div className="flex items-center gap-3">
        <input className="field" aria-label={`${title}: birth time`} type="time" disabled={p.noTime} value={p.birth_time} onChange={(e) => set({ ...p, birth_time: e.target.value })} />
        <label className="tap flex shrink-0 items-center gap-2 text-sm text-cream/80">
          <input type="checkbox" className="h-5 w-5 accent-[#ffd166]" checked={p.noTime} onChange={(e) => set({ ...p, noTime: e.target.checked, birth_time: "" })} />
          Don&apos;t know
        </label>
      </div>
      <PlaceInput value={p.place} onChange={(place) => set({ ...p, place })} />
    </div>
  );
}

export default function ScanForm() {
  const router = useRouter();
  const ref = useSearchParams().get("ref");
  const [mode, setMode] = useState<(typeof MODES)[number]["id"]>("partner");
  const [a, setA] = useState<P>(empty);
  const [b, setB] = useState<P>(empty);
  const [hide, setHide] = useState(false);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const started = useRef(false);

  const onAny = () => { if (!started.current) { started.current = true; track("input_started"); } };
  const ok = (p: P) => p.nick.trim() && p.birth_date && p.place && (p.noTime || p.birth_time);
  const ready = ok(a) && ok(b) && consent;

  async function submit() {
    setErr("");
    if (!ready) { setErr(!consent ? "Tick the box below to continue." : "Fill both people: name, date, time (or 'don't know') and city."); return; }
    setBusy(true);
    const toBody = (p: P) => ({ nick: p.nick.trim(), birth_date: p.birth_date, birth_time: p.noTime ? null : p.birth_time, place_id: p.place!.id });
    const r = await fetch("/api/scan", { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ mode, a: toBody(a), b: toBody(b), hide_names: hide, consent: true, ref }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setErr(j.error ?? "Something broke. Try again."); setBusy(false); return; }
    queueReveal(j.id);
    router.push(`/s/${j.id}`);
  }

  return (
    <div id="check" className="space-y-4" onChangeCapture={onAny}>
      <div className="text-sm font-semibold text-cream/80">Who are we checking?</div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Who are we checking">
        {MODES.map((m) => (
          <button key={m.id} type="button" onClick={() => setMode(m.id)} aria-pressed={mode === m.id}
            className={`tap rounded-full px-4 py-2 text-sm font-semibold transition ${mode === m.id ? "bg-haldi text-ink" : "bg-white/10 text-cream/90"}`}>
            {m.emoji} {m.label}
          </button>
        ))}
      </div>
      <PersonFields title="You" p={a} set={setA} nickPh="Your name or nickname" />
      <PersonFields title={`Your ${MODES.find((m) => m.id === mode)!.label.toLowerCase()}`} p={b} set={setB} nickPh="Their name or nickname" />

      <label className="flex items-start gap-3 text-sm text-cream/80">
        <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[#ffd166]" checked={hide} onChange={(e) => setHide(e.target.checked)} />
        Hide names on share cards (shows &quot;Person A × Person B&quot;)
      </label>
      <label className="flex items-start gap-3 text-sm text-cream/80">
        <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[#ffd166]" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        <span>I&apos;m 18+, and I&apos;m okay using the other person&apos;s birth details for a just-for-fun check. Details auto-delete in 30 days. <a className="underline" href="/privacy">Privacy</a></span>
      </label>

      {err && <p role="alert" className="text-sm font-semibold text-coral">{err}</p>}
      <button className="btn-primary btn-shine" disabled={busy} onClick={submit}>
        {busy ? "Reading the stars…" : "Check our kundli · free"}
      </button>
      <p className="text-center text-xs text-cream/50">Free result in seconds. No login, no card. For entertainment only.</p>
    </div>
  );
}
