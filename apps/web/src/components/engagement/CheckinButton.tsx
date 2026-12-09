"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { BADGE_LABELS } from "./badgeLabels";

export default function CheckinButton({ done, streak }: { done: boolean; streak: number }) {
  const router = useRouter();
  const [state, setState] = useState<{ done: boolean; msg: string; busy: boolean }>({ done, msg: "", busy: false });

  async function go() {
    setState((s) => ({ ...s, busy: true }));
    const r = await fetch("/api/daily/checkin", { method: "POST" });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setState({ done: false, busy: false, msg: j.error ?? "Try again." }); return; }
    const parts = [`🔥 ${j.streak}-day Graha Streak`];
    if (j.coins) parts.push(`+${j.coins} Karma Coins`);
    if (j.xp) parts.push(`+${j.xp} XP`);
    for (const b of j.newBadges ?? []) parts.push(`New badge: ${BADGE_LABELS[b] ?? b}`);
    setState({ done: true, busy: false, msg: parts.join(" · ") });
    router.refresh();
  }

  if (state.done && !state.msg)
    return <div className="rounded-full bg-white/10 px-4 py-3 text-center text-sm font-semibold">✅ Checked in today · 🔥 {streak}-day streak</div>;
  return (
    <div className="space-y-2">
      {!state.done && (
        <button className="btn-primary" disabled={state.busy} onClick={go}>
          {state.busy ? "Aligning planets…" : "Check in · +5 Karma Coins"}
        </button>
      )}
      {state.msg && <p className="rise text-center text-sm font-semibold text-haldi">{state.msg}</p>}
    </div>
  );
}
