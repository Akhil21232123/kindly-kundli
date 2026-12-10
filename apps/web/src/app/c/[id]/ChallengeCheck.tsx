"use client";
/** Challenge form (same logic as before: POST /api/referral/challenge with only the friend's half), new design system. */
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Checkbox, Chips, CityCombobox, DateSegments, Icon, TextInput, TimeInput, pointAt, type City } from "@/components/ds";
import { track } from "@/lib/analytics";
import "@/components/check/check.css";

const MODES = [
  { value: "friend", label: "Bestie", icon: "bestie" },
  { value: "crush", label: "Crush", icon: "crush" },
  { value: "partner", label: "Partner", icon: "partner" },
  { value: "ex", label: "Ex", icon: "ex" },
  { value: "cofounder", label: "Cofounder", icon: "cofounder" },
  { value: "roommate", label: "Roommate", icon: "roommate" },
] as const;
type Mode = (typeof MODES)[number]["value"];

export function ChallengeCheck({ scanId, sharerNick }: { scanId: string; sharerNick: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("friend");
  const [nick, setNick] = useState("");
  const [dob, setDob] = useState("");
  const [time, setTime] = useState<string | null>(null);
  const [city, setCity] = useState<City | null>(null);
  const [consent, setConsent] = useState(false);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit() {
    setErr(null);
    setTried(true);
    const bad = !nick.trim() ? "nick" : !dob ? "dob" : !city ? "city" : !consent ? "consent" : null;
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
    <div className="ck-card space-y-5" onKeyDown={(e) => { if (e.key === "Enter" && (e.target as HTMLElement).tagName === "INPUT" && !e.defaultPrevented && (e.target as HTMLInputElement).type !== "checkbox") { e.preventDefault(); void submit(); } }}>
      <div>
        <p className="t-h4 mb-3">What is {sharerNick} to you?</p>
        <Chips<Mode> label={`What is ${sharerNick} to you?`} value={mode} onChange={setMode} options={MODES.map((m) => ({ value: m.value, label: m.label, icon: m.icon }))} />
      </div>
      <div className="ck-fields">
        <div data-f="nick">
          <TextInput label="Your name or nickname" placeholder="e.g. Arjun" autoComplete="nickname" autoCapitalize="words" enterKeyHint="next" maxLength={24}
            value={nick} onChange={(e) => setNick(e.target.value)} error={tried && !nick.trim() ? "Add a name or nickname (up to 24 characters)." : undefined} valid={!!nick.trim()} />
        </div>
        <div className="ck-row2">
          <div data-f="dob"><DateSegments mode="self" value={dob} onChange={setDob} label="Your date of birth" error={tried && !dob ? "Enter the full date: DD / MM / YYYY." : undefined} /></div>
          <div data-f="time"><TimeInput value={time} onChange={setTime} /></div>
        </div>
        <div data-f="city"><CityCombobox value={city} onChange={setCity} label="Your birth city" error={tried && !city ? "Pick a city from the list so we get the coordinates right." : undefined} /></div>
      </div>
      <div data-f="consent" className={`ck-consent${tried && !consent ? " is-invalid" : ""}`}>
        <Checkbox checked={consent} onChange={setConsent} error={tried && !consent ? "Tick this to continue" : undefined}>
          I&apos;m 18+ and okay using my birth details for a just-for-fun check. {sharerNick} won&apos;t see them. Auto-deleted in 30 days.{" "}
          <a href="/privacy" className="font-semibold text-gold-400 underline underline-offset-2" onClick={(e) => e.stopPropagation()}>Privacy</a>
        </Checkbox>
      </div>
      {err && <p className="t-micro flex items-center gap-2 text-error-400" role="alert"><Icon name="alert" size={16} />{err}</p>}
      <Button variant="primary" block loading={busy} loadingLabel="Reading the stars…" onClick={submit}>Accept the challenge — free</Button>
      <p className="ck-reassure">
        <span><Icon name="login-off" size={14} />No login</span>
        <span><Icon name="card-off" size={14} />No card</span>
        <span><Icon name="clock" size={14} />Result in 30 sec</span>
      </p>
    </div>
  );
}
