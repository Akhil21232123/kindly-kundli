"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function NicknameForm() {
  const router = useRouter();
  const [nick, setNick] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  async function save() {
    setBusy(true); setErr("");
    const r = await fetch("/api/engagement/nickname", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ nickname: nick }) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) { setErr(j.error ?? "Try another."); return; }
    router.refresh();
  }
  return (
    <div className="card space-y-3 p-4">
      <div className="font-display text-lg font-extrabold">Pick a leaderboard nickname</div>
      <p className="text-xs text-cream/60">A handle, not your real name. You can set it once.</p>
      <div className="flex gap-2">
        <input className="field" maxLength={16} placeholder="e.g. shani_ka_shishya" value={nick} onChange={(e) => setNick(e.target.value)} />
        <button className="shrink-0 rounded-full bg-haldi px-5 font-bold text-ink disabled:opacity-50" disabled={busy || nick.trim().length < 3} onClick={save}>Save</button>
      </div>
      {err && <p className="text-sm font-semibold text-coral">{err}</p>}
    </div>
  );
}
