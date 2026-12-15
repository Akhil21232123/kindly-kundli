"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Button, Card, CityCombobox, DateSegments, Icon, Segmented, TimeInput, type City } from "@/components/ds";
import { RASHIS } from "@/lib/engagement/archetype";
import { RASHI_DEVA } from "@/lib/copy/id-lines";

export type DailySky = { id: string; nick: string; rashi: string };

/**
 * "Whose day?": one of your skies (one tap), pick a Moon rashi, or work it out from birth details (NOT stored).
 * The server remembers the choice in a cookie; `onSaved` closes a surrounding sheet.
 */
export default function RashiSetup({ compact = false, skies = [], current, onSaved }: { compact?: boolean; skies?: DailySky[]; current?: string | null; onSaved?: () => void }) {
  const router = useRouter();
  const [tab, setTab] = useState<"pick" | "birth">("pick");
  const [dob, setDob] = useState("");
  const [time, setTime] = useState<string | null>(null);
  const [city, setCity] = useState<City | null>(null);
  const [busy, setBusy] = useState<number | string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [fieldErr, setFieldErr] = useState<{ dob?: string; city?: string }>({});

  // the tapped choice stays busy until the new forecast is on screen (the refresh is a server render)
  const [refreshing, startRefresh] = useTransition();
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    if (!saved || refreshing) return;
    setSaved(false); setBusy(null); onSaved?.();
  }, [saved, refreshing, onSaved]);

  async function save(body: object, which: number | string) {
    setBusy(which); setErr(null);
    let r: Response;
    try { r = await fetch("/api/engagement/profile", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }); }
    catch { setBusy(null); setErr("Couldn't reach us. Check your connection and try again."); return; }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setBusy(null); setErr(j.error ?? "Something broke. Try again."); return; }
    setSaved(true);
    startRefresh(() => router.refresh());
  }

  function findMoon() {
    const e = { dob: dob ? undefined : "Enter the full date: DD / MM / YYYY.", city: city ? undefined : "Pick a city from the list so we get the coordinates right." };
    setFieldErr(e);
    if (e.dob || e.city) return;
    save({ birth: { birth_date: dob, birth_time: time, place_id: city!.id } }, "birth");
  }

  const body = (
    <div className="space-y-5">
      {skies.length > 0 && (
        <div className="rs-skies" role="group" aria-label="Your skies">
          {skies.map((k) => (
            <button key={k.id} type="button" className="ps-row" disabled={busy !== null} aria-busy={busy === k.id || undefined}
              aria-current={current === k.id || undefined} onClick={() => save({ sky: k.id }, k.id)}>
              <b>{k.nick}</b><span>{busy === k.id ? "Reading…" : `${k.rashi} Chandra`}</span>
            </button>
          ))}
          <p className="t-micro text-muted">Or pick a Chandra rashi:</p>
        </div>
      )}
      <Segmented<"pick" | "birth"> label="How do you want to set your Chandra rashi?" value={tab} onChange={setTab}
        options={[{ value: "pick", label: "I know it", icon: "moon" }, { value: "birth", label: "Work it out", icon: "star" }]} />
      {tab === "pick" ? (
        <ul className="grid grid-cols-3 gap-2 desk:grid-cols-4">
          {RASHIS.map((r, i) => (
            <li key={r}>
              <button type="button" disabled={busy !== null} onClick={() => save({ pick: i }, i)} aria-busy={busy === i || undefined}
                className="rs-pick">
                <span className="rs-pick__deva" lang="hi">{RASHI_DEVA[i]}</span>
                <span className="rs-pick__name">{r}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="space-y-4">
          <DateSegments id="rs-dob" mode="self" label="Your date of birth" value={dob} onChange={setDob} error={fieldErr.dob} />
          <TimeInput id="rs-time" value={time} onChange={setTime} />
          <CityCombobox id="rs-city" value={city} onChange={(c) => { setCity(c); if (c) setFieldErr((f) => ({ ...f, city: undefined })); }} error={fieldErr.city} />
          <p className="t-micro flex items-start gap-2 text-muted"><Icon name="shield" size={16} className="mt-0.5 shrink-0" />We keep only the computed signs. Your birth date, time and city are not stored. Time adds your Lagna.</p>
          <Button variant={compact ? "secondary" : "primary"} size="L" block loading={busy === "birth"} loadingLabel="Reading the sky" onClick={findMoon}>Find my Chandra rashi</Button>
        </div>
      )}
      <div aria-live="polite">{err && <p role="alert" className="t-micro flex items-center gap-2 text-error-400"><Icon name="alert" size={16} />{err}</p>}</div>
    </div>
  );

  if (compact) return body;
  return (
    <Card elevation={3} className="space-y-5">
      <div className="flex items-center gap-4">
        <div>
          <p className="t-kicker">One-time setup</p>
          <h2 className="t-h3 mt-1">First, your Chandra rashi</h2>
        </div>
      </div>
      <p className="t-body text-secondary">Vedic forecasts run on your Chandra rashi, not the sun sign from Instagram.</p>
      {body}
    </Card>
  );
}
