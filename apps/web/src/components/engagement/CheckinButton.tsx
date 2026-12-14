"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, toast } from "@/components/ds";
import { BADGE_LABELS } from "./badgeLabels";

export default function CheckinButton({ done, streak }: { done: boolean; streak: number }) {
  const router = useRouter();
  const [state, setState] = useState<{ done: boolean; msg: string; busy: boolean }>({ done, msg: "", busy: false });

  async function go() {
    setState((s) => ({ ...s, busy: true }));
    const r = await fetch("/api/daily/checkin", { method: "POST" });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setState({ done: false, busy: false, msg: "" }); toast(j.error ?? "Try again.", { tone: "error" }); return; }
    const parts = [`${j.streak}-day Graha Streak`];
    if (j.coins) parts.push(`+${j.coins} Karma Coins`);
    if (j.xp) parts.push(`+${j.xp} XP`);
    for (const b of j.newBadges ?? []) parts.push(`New badge: ${BADGE_LABELS[b] ?? b}`);
    setState({ done: true, busy: false, msg: parts.join(" · ") });
    toast(parts.join(" · "), { tone: "success" });
    router.refresh();
  }

  if (state.done)
    return (
      <div className="flex min-h-14 items-center justify-between gap-3 border-y border-ink px-1 py-3" role="status">
        <span className="x-label" style={{ color: "var(--ink)" }}>✓ Checked in today</span>
        <span className="x-mono text-[13px]">{state.msg || `${streak}-day streak`}</span>
      </div>
    );
  return (
    <Button variant="primary" size="L" block loading={state.busy} loadingLabel="Aligning planets" onClick={go}>
      Check in · +5 coins
    </Button>
  );
}
