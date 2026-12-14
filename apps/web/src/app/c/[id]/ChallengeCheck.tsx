"use client";
/** Challenge form (POST /api/referral/challenge with only the friend's half), v3 data-entry sheet. No consent checkbox:
 *  accepting confirms 18+ (mono line under the button), the body always carries consent: true (design v3 §9). */
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, CityCombobox, DateSegments, TextInput, TimeInput, pointAt, type City } from "@/components/ds";
import { track } from "@/lib/analytics";
import "@/components/check/check.css";

const MODES = [
  { value: "friend", label: "Bestie" },
  { value: "crush", label: "Crush" },
  { value: "partner", label: "Partner" },
  { value: "ex", label: "Ex" },
  { value: "cofounder", label: "Cofounder" },
  { value: "roommate", label: "Roommate" },
] as const;
const L = (n: number, t: string) => <><span className="ck-no" aria-hidden="true">{String(n).padStart(2, "0")} ·</span> {t}</>;
type Mode = (typeof MODES)[number]["value"];

export function ChallengeCheck({ scanId, sharerNick }: { scanId: string; sharerNick: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("friend");
  const [nick, setNick] = useState("");
  const [dob, setDob] = useState("");
  const [time, setTime] = useState<string | null>(null);
  const [city, setCity] = useState<City | null>(null);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit() {
    setErr(null);
    setTried(true);
    const bad = !nick.trim() ? "nick" : !dob ? "dob" : !city ? "city" : null;
    if (bad) { requestAnimationFrame(() => pointAt(document.querySelector<HTMLElement>(`[data-f="${bad}"]`))); return; }
    setBusy(true);
    const r = await fetch("/api/referral/challenge", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ scanId, mode, consent: true, me: { nick: nick.trim(), birth_date: dob, birth_time: time, place_id: city!.id } }),
    }).catch(() => null);
    const j = r ? await r.json().catch(() => ({})) : {};
    if (!r?.ok) { setErr(j.error ?? "Couldn't reach the stars. Try again."); setBusy(false); return; }
    track("challenge_submitted");
    router.push(`/check/${j.id}`);
  }

  return (
    <div className="ck-sheet" onKeyDown={(e) => { if (e.key === "Enter" && (e.target as HTMLElement).tagName === "INPUT" && !e.defaultPrevented) { e.preventDefault(); void submit(); } }}>
      <div className="ck-strip"><h2 style={{ font: "inherit", letterSpacing: "inherit", margin: 0 }}>Form · Accept the challenge</h2><span>Only your half</span></div>
      <div className="ck-sheet__body" style={{ display: "grid", gap: 18 }}>
        <div>
          <p id="ch-relq" className="ck-lbl"><b>What is {sharerNick} to you?</b></p>
          <div className="ck-seg" role="radiogroup" aria-labelledby="ch-relq" style={{ gridAutoFlow: "row", gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
            {MODES.map((m, i) => (
              <button key={m.value} type="button" role="radio" aria-checked={mode === m.value} onClick={() => setMode(m.value)}
                style={{ borderLeft: i % 3 ? "1px solid var(--ink)" : 0, borderTop: i >= 3 ? "1px solid var(--ink)" : 0 }}>{m.label}</button>
            ))}
          </div>
        </div>
        <div className="ck-fields ck-cfields">
          <div data-f="nick">
            <TextInput label={L(1, "Your name or nickname")} placeholder="e.g. Arjun" autoComplete="nickname" autoCapitalize="words" enterKeyHint="next" maxLength={24}
              value={nick} onChange={(e) => setNick(e.target.value)} error={tried && !nick.trim() ? "Add a name or nickname (up to 24 characters)." : undefined} valid={!!nick.trim()} />
          </div>
          <div className="ck-row2">
            <div data-f="dob"><DateSegments mode="self" value={dob} onChange={setDob} label={L(2, "Your date of birth")} error={tried && !dob ? "Enter the full date: DD / MM / YYYY." : undefined} /></div>
            <div data-f="time"><TimeInput value={time} onChange={setTime} label={L(3, "Your birth time")} /></div>
          </div>
          <div data-f="city"><CityCombobox value={city} onChange={setCity} label={L(4, "Your birth city")} error={tried && !city ? "Pick a city from the list so we get the coordinates right." : undefined} /></div>
        </div>
      </div>
      <div className="ck-sheet__foot">
        {err && <p className="ck-errline" role="alert" style={{ margin: 0 }}>ERR {err}</p>}
        <Button variant="primary" block loading={busy} loadingLabel="Reading the stars…" onClick={submit}>Accept the challenge — free</Button>
        <p className="ck-legal" data-consent-line>
          By accepting, you confirm you&apos;re 18+ and okay using your details. {sharerNick} won&apos;t see them. Auto-deleted in 30 days ·{" "}
          <a href="/privacy">Privacy</a>
        </p>
      </div>
    </div>
  );
}
