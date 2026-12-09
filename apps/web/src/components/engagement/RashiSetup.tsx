"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { RASHIS, SIGNS } from "@/lib/engagement/archetype";

const EMOJI = ["♈", "♉", "♊", "♋", "♌", "♍", "♎", "♏", "♐", "♑", "♒", "♓"];

function PlacePicker({ onPick }: { onPick: (p: { id: number; label: string } | null) => void }) {
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<string | null>(null);
  const [opts, setOpts] = useState<{ id: number; label: string }[]>([]);
  const t = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    clearTimeout(t.current);
    if (sel === q || q.trim().length < 2) { setOpts([]); return; }
    t.current = setTimeout(async () => {
      const r = await fetch(`/api/places?q=${encodeURIComponent(q)}`);
      if (r.ok) setOpts(await r.json());
    }, 180);
  }, [q, sel]);
  return (
    <div className="relative">
      <input className="field" placeholder="Birth city (e.g. Jaipur)" value={q} autoComplete="off"
        onChange={(e) => { setQ(e.target.value); setSel(null); onPick(null); }} />
      {opts.length > 0 && (
        <ul className="absolute z-20 mt-2 w-full overflow-hidden rounded-2xl border border-white/15 bg-plum shadow-2xl">
          {opts.map((o) => (
            <li key={o.id}><button type="button" className="w-full px-4 py-3 text-left hover:bg-white/10"
              onClick={() => { onPick(o); setSel(o.label); setQ(o.label); setOpts([]); }}>{o.label}</button></li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** One-time setup: pick your moon rashi, or compute it from birth details (details are NOT stored). */
export default function RashiSetup({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const [tab, setTab] = useState<"pick" | "birth">("pick");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [place, setPlace] = useState<{ id: number; label: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function save(body: object) {
    setBusy(true); setErr("");
    const r = await fetch("/api/engagement/profile", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) { setErr(j.error ?? "Something broke."); return; }
    router.refresh();
  }

  return (
    <div className="card relative space-y-4 p-5 focus-within:z-30">
      {!compact && (
        <div>
          <div className="font-display text-xl font-extrabold">First, your Moon rashi 🌙</div>
          <p className="mt-1 text-sm text-cream/70">Vedic forecasts run on your Moon sign, not the sun sign from Instagram.</p>
        </div>
      )}
      <div className="flex gap-2 text-sm font-semibold">
        <button className={`rounded-full px-4 py-2 ${tab === "pick" ? "bg-haldi text-ink" : "bg-white/10"}`} onClick={() => setTab("pick")}>I know it</button>
        <button className={`rounded-full px-4 py-2 ${tab === "birth" ? "bg-haldi text-ink" : "bg-white/10"}`} onClick={() => setTab("birth")}>Work it out for me</button>
      </div>
      {tab === "pick" ? (
        <div className="grid grid-cols-3 gap-2">
          {RASHIS.map((r, i) => (
            <button key={r} disabled={busy} onClick={() => save({ pick: i })}
              className="rounded-2xl bg-white/8 px-2 py-3 text-center transition hover:bg-white/15 active:scale-95 disabled:opacity-50">
              <div className="text-xl">{EMOJI[i]}</div>
              <div className="text-sm font-bold">{r}</div>
              <div className="text-[11px] text-cream/60">{SIGNS[i]}</div>
            </button>
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          <input className="field" type="date" min="1940-01-01" value={date} onChange={(e) => setDate(e.target.value)} />
          <input className="field" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
          <p className="-mt-1 text-xs text-cream/55">Time optional (adds your Lagna and unlocks Mythic cards).</p>
          <PlacePicker onPick={setPlace} />
          <button className="btn-primary" disabled={busy || !date || !place}
            onClick={() => save({ birth: { birth_date: date, birth_time: time || null, place_id: place!.id } })}>
            {busy ? "Reading the sky…" : "Find my Moon"}
          </button>
          <p className="text-center text-xs text-cream/50">We keep only the computed signs. Your birth date, time and city are not stored.</p>
        </div>
      )}
      {err && <p className="text-sm font-semibold text-coral">{err}</p>}
    </div>
  );
}
