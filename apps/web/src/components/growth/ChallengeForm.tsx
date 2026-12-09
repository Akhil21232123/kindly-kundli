"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { track } from "../track";

const MODES = [
  { id: "friend", label: "Bestie", emoji: "👯" },
  { id: "crush", label: "Crush", emoji: "🫣" },
  { id: "partner", label: "Partner", emoji: "💞" },
  { id: "ex", label: "Ex", emoji: "🥀" },
  { id: "cofounder", label: "Cofounder", emoji: "🚀" },
  { id: "roommate", label: "Roommate", emoji: "🛏️" },
] as const;

type Place = { id: number; label: string } | null;

// Copied from ScanForm's PlaceInput (ScanForm is owned by another agent).
function PlaceInput({ value, onChange }: { value: Place; onChange: (p: Place) => void }) {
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

export default function ChallengeForm({ scanId, sharerNick }: { scanId: string; sharerNick: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<(typeof MODES)[number]["id"]>("friend");
  const [nick, setNick] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [noTime, setNoTime] = useState(false);
  const [place, setPlace] = useState<Place>(null);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const ready = nick.trim() && date && place && (noTime || time) && consent;

  async function submit() {
    setErr("");
    if (!ready) { setErr(!consent ? "Tick the box below to continue." : "Fill your name, date, time (or 'don't know') and city."); return; }
    setBusy(true);
    const r = await fetch("/api/referral/challenge", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ scanId, mode, consent: true, me: { nick: nick.trim(), birth_date: date, birth_time: noTime ? null : time, place_id: place!.id } }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setErr(j.error ?? "Something broke. Try again."); setBusy(false); return; }
    track("challenge_submitted");
    router.push(`/s/${j.id}`);
  }

  return (
    <div className="space-y-4">
      <div className="text-sm text-cream/80">What is {sharerNick} to you?</div>
      <div className="flex flex-wrap gap-2">
        {MODES.map((m) => (
          <button key={m.id} type="button" onClick={() => setMode(m.id)}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${mode === m.id ? "bg-haldi text-ink" : "bg-white/10 text-cream/90"}`}>
            {m.emoji} {m.label}
          </button>
        ))}
      </div>
      <div className="card relative space-y-3 p-4 focus-within:z-30">
        <div className="text-sm font-semibold uppercase tracking-widest text-haldi">You</div>
        <input className="field" placeholder="Your name or nickname" maxLength={24} value={nick} onChange={(e) => setNick(e.target.value)} />
        <label className="block text-xs text-cream/60">Date of birth</label>
        <input className="field" type="date" min="1940-01-01" value={date} onChange={(e) => setDate(e.target.value)} />
        <div className="flex items-center gap-3">
          <input className="field" type="time" disabled={noTime} value={time} onChange={(e) => setTime(e.target.value)} />
          <label className="flex shrink-0 items-center gap-2 text-sm text-cream/80">
            <input type="checkbox" checked={noTime} onChange={(e) => { setNoTime(e.target.checked); setTime(""); }} />
            Don&apos;t know
          </label>
        </div>
        <PlaceInput value={place} onChange={setPlace} />
      </div>
      <label className="flex items-start gap-3 text-sm text-cream/80">
        <input type="checkbox" className="mt-1" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        <span>I&apos;m 18+ and okay using my birth details for a just-for-fun check. {sharerNick} will not see your birth details. Details auto-delete in 30 days. <a className="underline" href="/privacy">Privacy</a></span>
      </label>
      {err && <p className="text-sm font-semibold text-coral">{err}</p>}
      <button className="btn-primary" disabled={busy} onClick={submit}>{busy ? "Reading the stars…" : "Accept the challenge · free"}</button>
    </div>
  );
}
