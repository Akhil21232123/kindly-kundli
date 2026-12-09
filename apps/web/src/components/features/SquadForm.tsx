"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import PersonFields, { Consent, emptyP, okP, toBody, type P } from "./PersonFields";

/** mode "create": name the squad + your own details. mode "join": ONLY your own details. */
export default function SquadForm({ mode, squadId }: { mode: "create" | "join"; squadId?: string }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [p, setP] = useState<P>(emptyP);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function submit() {
    setErr("");
    if (mode === "create" && !name.trim()) return setErr("Give your squad a name.");
    if (!okP(p)) return setErr("Fill nickname, date, time (or 'don't know') and city.");
    if (!consent) return setErr("Tick the box below to continue.");
    setBusy(true);
    const url = mode === "create" ? "/api/squad" : `/api/squad/${squadId}/join`;
    const body = mode === "create" ? { name: name.trim(), me: toBody(p), consent: true } : { me: toBody(p), consent: true };
    const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok && !j.already) { setErr(j.error ?? "Something broke. Try again."); setBusy(false); return; }
    router.push(`/squad/${j.id ?? squadId}`);
  }

  return (
    <div className="space-y-4">
      {mode === "create" && (
        <div className="card space-y-3 p-4">
          <div className="text-sm font-semibold uppercase tracking-widest text-haldi">Squad name</div>
          <input className="field" maxLength={24} placeholder="e.g. Hostel B Menace" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
      )}
      <PersonFields title="You (only you)" p={p} set={setP} nickPh="Your nickname" />
      <p className="text-xs text-cream/60">Your birth details stay private. Squad mates only ever see your nickname.</p>
      <Consent checked={consent} onChange={setConsent} />
      {err && <p className="text-sm font-semibold text-coral">{err}</p>}
      <button className="btn-primary" disabled={busy} onClick={submit}>
        {busy ? "Adding you to the stars…" : mode === "create" ? "Create squad · free" : "Join the squad"}
      </button>
    </div>
  );
}
