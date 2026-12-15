"use client";
/** /v/<id>: someone's invite. Their Chandra glows in brass on their real sky; you make your own sky to match. */
import { useLiveForm } from "@/lib/live-form";
import { CosmicLoader } from "@/components/loader/CosmicLoader";
import { postJSON } from "@/lib/net";
import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import { SkyStage, type SkyScene } from "@/components/sky";
import { Btn, Caption, Panel, Title } from "@/components/film";
import type { IdView } from "@/lib/cosmic";
import { emptyPerson, PersonFields, personBody, personError, type PersonState } from "./PersonFields";
import { viewBodies } from "./sky-view";

const REL_LINE: Record<string, string> = { crush: "crush wala match", partner: "partner check", ex: "ex ka post-mortem", bestie: "bestie test", roommate: "roommate survival check", cofounder: "co-founder compatibility" };

export function InviteView({ v, rel, skies = [] }: { v: IdView; rel: string; skies?: { id: string; nick: string; rashi: string }[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [p, setP] = useState<PersonState>(emptyPerson);
  const [err, setErr] = useState<{ field?: string; msg: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const alive = useLiveForm(() => setBusy(false));
  const scene = useMemo<SkyScene>(() => v.sky
    ? { kind: "still", lat: v.sky.lat, lst: v.sky.lst, bodies: viewBodies(v.sky, { tone: "brass", who: v.nick }), ayanamsa: v.sky.ayanamsa ?? undefined }
    : { kind: "live", place: { lat: 28.61, lon: 77.21 } }, [v]);

  const [usedSky, setUsedSky] = useState<string | null>(null);
  async function submit(e: FormEvent | null, sky?: { id: string; nick: string }) {
    e?.preventDefault();
    if (!sky) { const pe = personError(p, "you"); if (pe) return setErr(pe); }
    setBusy(true); setErr(null); setUsedSky(sky?.nick ?? null);
    const r = await postJSON<{ checkId: string }>("/api/pair/invite", sky ? { to: v.id, relationship: rel, sky: sky.id } : { to: v.id, relationship: rel, me: personBody(p) });
    if (!r.ok) { setErr({ msg: r.error, field: typeof r.data.field === "string" ? (r.data.field as "nick") : undefined }); setBusy(false); return; }
    if (alive.current) router.push(`/check/${r.data.checkId}`); else setBusy(false);
  }

  return (
    <div className="f-scene">
      <SkyStage scene={scene} dim={open ? 0.4 : 0.1} />
      <div className="f-scene__ui">
        {!open ? (
          <div className="hf-mid f-in">
            <Caption tone="bright">Invite · {REL_LINE[rel] ?? "kundli match"}</Caption>
            <Title size="l">{v.nick} wants to match skies with <em>you.</em></Title>
            <p className="yh-line" style={{ margin: 0 }}>That brass Chandra is {v.nick}&apos;s Chandra, the night they were born. Add yours: 36-point Guna Milan, both your Chandras on one sky, and a roast for you both. Your birth details stay hidden from {v.nick}.</p>
            <Btn block glyph="↺" onClick={() => setOpen(true)}>Add my sky</Btn>
            <Caption className="hf-notice">Free · no sign-up · the score stays sealed until one of you unlocks it</Caption>
          </div>
        ) : (
          <Panel as="form" className="hf-form f-in" onSubmit={submit} noValidate style={{ marginTop: "auto" }}>
            <div className="hf-top"><Caption tone="bright">Your birth sky</Caption><button type="button" className="f-cap" onClick={() => setOpen(false)}>Close ×</button></div>
            {skies.length > 0 && (
              <div className="ps-list" style={{ padding: 0 }} role="group" aria-label="Use a sky you made">
                {skies.map((k) => (
                  <button key={k.id} type="button" className="ps-row" disabled={busy} onClick={() => void submit(null, k)}>
                    <b>I&apos;m {k.nick}</b><span>{k.rashi} · use this sky →</span>
                  </button>
                ))}
                <p className="f-cap" style={{ marginTop: 12 }}>Or enter your details:</p>
              </div>
            )}
            <PersonFields p={p} set={setP} who="you" err={err} idPrefix="me" />
            {err && !err.field && <p className="hf-error" role="alert">{err.msg}</p>}
            <Btn type="submit" block glyph="→" busy={busy}>Match my sky with {v.nick}</Btn>
            {busy && <CosmicLoader kind="match" names={[usedSky ?? (p.nick.trim() || "you"), v.nick]} />}
            <Caption className="hf-notice">Nicknames only · Birth details auto-delete in 30 days</Caption>
          </Panel>
        )}
      </div>
    </div>
  );
}
