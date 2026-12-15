"use client";
/** Daily check-in: keeps the Graha Streak going (coins/XP are parked, so they're not mentioned). */
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Btn } from "@/components/film";
import { postJSON } from "@/lib/net";

export default function CheckinButton({ done, streak }: { done: boolean; streak: number }) {
  const router = useRouter();
  const [s, setS] = useState<{ done: boolean; streak: number; busy: boolean; err: string | null }>({ done, streak, busy: false, err: null });

  async function go() {
    setS((x) => ({ ...x, busy: true, err: null }));
    const r = await postJSON<{ streak: number }>("/api/daily/checkin", {});
    if (!r.ok) { setS((x) => ({ ...x, busy: false, err: r.error })); return; }
    setS({ done: true, streak: r.data.streak, busy: false, err: null });
    window.dispatchEvent(new Event("aa:checked-in")); // the one moment the home-screen offer may appear (InstallPrompt)
    router.refresh();
  }

  if (s.done)
    return (
      <div className="dk-streak" role="status">
        <span className="dk-streak__flame" aria-hidden>✦</span>
        <span>Checked in today · <b>{s.streak}</b>-day Graha Streak</span>
      </div>
    );
  return (
    <>
      <Btn block glyph="✦" busy={s.busy} onClick={go}>{streak > 0 ? `Check in · keep your ${streak}-day streak` : "Check in · start a streak"}</Btn>
      {s.err && <p className="hf-error" role="alert">{s.err}</p>}
    </>
  );
}
