"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { track } from "../track";
import PersonFields, { Consent, emptyP, okP, toBody, type P } from "./PersonFields";

const LEVELS = [
  { id: "mild", label: "Mild", emoji: "🌶", note: "Gentle teasing. Safe for the family group." },
  { id: "medium", label: "Medium", emoji: "🌶🌶", note: "Bestie-level honesty." },
  { id: "spicy", label: "Spicy", emoji: "🌶🌶🌶", note: "Cheeky. Still never cruel." },
] as const;

export default function RoastForm({ from }: { from: { id: string; nick: string } | null }) {
  const router = useRouter();
  const [subject, setSubject] = useState<"self" | "friend">("self");
  const [p, setP] = useState<P>(emptyP);
  const [lvl, setLvl] = useState(1);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const started = useRef(false);
  const self = subject === "self" || !!from;

  async function submit() {
    setErr("");
    if (!okP(p)) return setErr("Fill nickname, date, time (or 'don't know') and city.");
    if (!consent) return setErr("Tick the box below to continue.");
    setBusy(true);
    const r = await fetch("/api/roast", { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...toBody(p), intensity: LEVELS[lvl].id, subject: self ? "self" : "friend", from: from?.id ?? null, consent: true }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setErr(j.error ?? "Something broke. Try again."); setBusy(false); return; }
    router.push(`/roast/${j.id}`);
  }

  return (
    <div className="space-y-4" onChangeCapture={() => { if (!started.current) { started.current = true; track("roast_input_started", from?.id); } }}>
      {!from && (
        <div className="grid grid-cols-2 gap-2">
          {(["self", "friend"] as const).map((s) => (
            <button key={s} type="button" onClick={() => setSubject(s)}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition ${subject === s ? "bg-haldi text-ink" : "bg-white/10 text-cream/90"}`}>
              {s === "self" ? "🔥 Roast me" : "🎯 Roast a friend"}
            </button>
          ))}
        </div>
      )}
      {!self && <p className="text-xs text-cream/60">Only roast friends who&apos;re in on the joke. Better: roast yourself first and send them the link so they enter their own details.</p>}
      <PersonFields title={self ? "You" : "Your friend"} p={p} set={setP} nickPh={self ? "Your nickname" : "Their nickname"} />

      <div className="card space-y-3 p-4">
        <div className="flex items-center justify-between">
          <div className="text-sm font-semibold uppercase tracking-widest text-haldi">Heat level</div>
          <div className="font-semibold">{LEVELS[lvl].emoji} {LEVELS[lvl].label}</div>
        </div>
        <input type="range" min={0} max={2} step={1} value={lvl} onChange={(e) => setLvl(Number(e.target.value))}
          className="w-full accent-[#ff5f6d]" aria-label="Roast intensity" />
        <div className="flex justify-between text-xs text-cream/60"><span>Mild</span><span>Medium</span><span>Spicy</span></div>
        <p className="text-xs text-cream/70">{LEVELS[lvl].note}</p>
      </div>

      <Consent checked={consent} onChange={setConsent}>{!self && ", and my friend is okay with me using their birth details for a just-for-fun roast"}</Consent>
      {err && <p className="text-sm font-semibold text-coral">{err}</p>}
      <button className="btn-primary" disabled={busy} onClick={submit}>{busy ? "Sharpening the roast…" : "Roast me · free"}</button>
      <p className="text-center text-xs text-cream/50">Roasts habits, never caste, religion, body or looks. For entertainment only.</p>
    </div>
  );
}
