"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { detectCrisis, type CrisisKind } from "@/lib/features/safety";
import { CHIPS, type ChipId } from "@/lib/features/decodeCopy";
import { track } from "../track";
import PersonFields, { Consent, emptyP, okP, toBody, type P } from "./PersonFields";
import SafetyCard from "./SafetyCard";

export default function DecodeForm({ scan }: { scan: { id: string; a: string; b: string } | null }) {
  const router = useRouter();
  const [a, setA] = useState<P>(emptyP);
  const [b, setB] = useState<P>(emptyP);
  const [useScan, setUseScan] = useState(!!scan);
  const [chips, setChips] = useState<ChipId[]>([]);
  const [context, setContext] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [safety, setSafety] = useState<CrisisKind | null>(null);
  const started = useRef(false);

  const toggle = (c: ChipId) => setChips((xs) => (xs.includes(c) ? xs.filter((x) => x !== c) : xs.length >= 3 ? xs : [...xs, c]));

  async function submit() {
    setErr("");
    // Safety before anything else: no validation nags, no request, no charge.
    const crisis = detectCrisis(context, chips.map((c) => CHIPS.find((x) => x.id === c)?.label).join(" "));
    if (crisis) { track("decode_safety_shown", undefined, { kind: crisis }); setSafety(crisis); window.scrollTo({ top: 0 }); return; }
    if (!chips.length) return setErr("Pick what's going on (at least one).");
    if (!useScan && !(okP(a) && okP(b))) return setErr("Fill both people: name, date, time (or 'don't know') and city.");
    if (!consent) return setErr("Tick the box below to continue.");
    setBusy(true);
    const body = useScan && scan ? { scan: scan.id } : { a: toBody(a), b: toBody(b) };
    const r = await fetch("/api/decode", { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...body, chips, context: context.trim() || null, consent: true }) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (j.safety) { setSafety(j.safety); window.scrollTo({ top: 0 }); return; }
    if (!r.ok) { setErr(j.error ?? "Something broke. Try again."); if (r.status === 403) setUseScan(false); return; }
    setBusy(true);
    router.push(`/decode/${j.id}`);
  }

  if (safety) return <SafetyCard kind={safety} onBack={() => { setSafety(null); setContext(""); }} />;

  return (
    <div className="space-y-4" onChangeCapture={() => { if (!started.current) { started.current = true; track("decode_input_started"); } }}>
      <div className="card space-y-3 p-4">
        <div className="text-sm font-semibold uppercase tracking-widest text-haldi">What&apos;s the kalesh?</div>
        <div className="flex flex-wrap gap-2">
          {CHIPS.map((c) => (
            <button key={c.id} type="button" onClick={() => toggle(c.id)}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition ${chips.includes(c.id) ? "bg-haldi text-ink" : "bg-white/10 text-cream/90"}`}>
              {c.emoji} {c.label}
            </button>
          ))}
        </div>
        <input className="field" maxLength={140} placeholder="One line of context (optional)" value={context} onChange={(e) => setContext(e.target.value)} />
        <div className="text-right text-xs text-cream/50">{context.length}/140 · never saved</div>
      </div>

      {scan && useScan ? (
        <div className="card flex items-center justify-between gap-3 p-4">
          <div><div className="text-xs uppercase tracking-widest text-haldi">Using your check</div><div className="font-display text-lg font-extrabold">{scan.a} × {scan.b}</div></div>
          <button className="text-sm underline" onClick={() => setUseScan(false)}>Enter new</button>
        </div>
      ) : (
        <>
          <PersonFields title="You" p={a} set={setA} nickPh="Your nickname" />
          <PersonFields title="Your person" p={b} set={setB} nickPh="Their nickname" />
        </>
      )}

      <Consent checked={consent} onChange={setConsent}>, and I&apos;m okay using the other person&apos;s birth details for a just-for-fun check</Consent>
      {err && <p className="text-sm font-semibold text-coral">{err}</p>}
      <button className="btn-primary" disabled={busy} onClick={submit}>{busy ? "Reading today's sky…" : "Decode the kalesh · free"}</button>
      <p className="text-center text-xs text-cream/50">Uses both charts + today&apos;s planets. For entertainment only.</p>
    </div>
  );
}
