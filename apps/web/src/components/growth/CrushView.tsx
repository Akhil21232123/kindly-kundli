"use client";
/**
 * /k/<id>: an anonymous crush-check link, from the recipient's side. No sender name (unless the sender chose to show
 * it), no sender sky. Two clear choices: add my sky (both get the free match; the score stays sealed until someone
 * pays) or "Not interested" (closes the link for good and deletes anything added). No timers, no pressure.
 */
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { CosmicLoader } from "@/components/loader/CosmicLoader";
import { SkyStage } from "@/components/sky";
import { Btn, BtnLink, Caption, Panel, Title } from "@/components/film";
import { emptyPerson, PersonFields, personBody, personError, type PersonState } from "@/components/cosmic/PersonFields";
import { postJSON } from "@/lib/net";
import "./growth.css";
import { useLiveForm } from "@/lib/live-form";

export type CrushState =
  | { kind: "open"; from: string | null; days: number }
  | { kind: "answered"; from: string | null; checkId: string; asked: boolean; reveal: boolean }
  | { kind: "closed" | "used" };

export function CrushView({ id, s, skies = [] }: { id: string; s: CrushState; skies?: { id: string; nick: string; rashi: string }[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [p, setP] = useState<PersonState>(emptyPerson);
  const [err, setErr] = useState<{ field?: string; msg: string } | null>(null);
  const [busy, setBusy] = useState<"accept" | "decline" | "ask" | null>(null);
  const [done, setDone] = useState<"declined" | "asked" | null>(null);
  const [confirm, setConfirm] = useState(false);
  const alive = useLiveForm(() => setBusy(null));
  const who = s.kind === "open" || s.kind === "answered" ? s.from : null;

  async function act(action: "decline" | "ask") {
    setBusy(action); setErr(null);
    const r = await postJSON(`/api/crush/${id}`, { action });
    setBusy(null);
    if (!r.ok) return setErr({ msg: r.error });
    setDone(action === "decline" ? "declined" : "asked");
  }
  async function submit(e: FormEvent | null, sky?: string) {
    e?.preventDefault();
    if (!sky) { const pe = personError(p, "you"); if (pe) return setErr(pe); }
    setBusy("accept"); setErr(null);
    const r = await postJSON<{ checkId: string }>(`/api/crush/${id}`, sky ? { action: "accept", sky } : { action: "accept", me: personBody(p) });
    if (!r.ok) { setErr({ msg: r.error, field: typeof r.data.field === "string" ? r.data.field : undefined }); setBusy(null); return; }
    if (alive.current) router.push(`/check/${r.data.checkId}`); else setBusy(null);
  }

  const closed = (t: string, line: string) => (
    <div className="hf-mid f-in">
      <Title size="l">{t}</Title>
      <p className="yh-line" style={{ margin: 0 }}>{line}</p>
      <BtnLink href="/?start=1" block glyph="↺">Rewind my own sky</BtnLink>
    </div>
  );

  let body;
  if (done === "declined") body = closed("Done. This link is closed.", "Anything you added through it has been deleted. Nobody is told why.");
  else if (s.kind === "closed") body = closed("This link is closed.", "It was closed or it ran out. Nothing to do here.");
  else if (s.kind === "used") body = closed("This link was already used.", "Someone else answered it first.");
  else if (s.kind === "answered") {
    body = (
      <div className="hf-mid f-in">
        <Caption tone="bright">Anonymous check · you answered</Caption>
        <Title size="l">Your match with {who ?? "someone"} is ready.</Title>
        <p className="yh-line" style={{ margin: 0 }}>{who ? `${who} chose to show their name.` : "Their name stays hidden unless they choose to show it."} Your birth details are never shown to them.</p>
        <BtnLink href={`/check/${s.checkId}`} block glyph="→">Open our match</BtnLink>
        {!who && (s.asked || done === "asked"
          ? <Caption>We told them you&apos;d like to know who. It&apos;s their choice.</Caption>
          : <Btn variant="line" block busy={busy === "ask"} onClick={() => void act("ask")}>I&apos;d like to know who</Btn>)}
        {!confirm ? <Btn variant="text" onClick={() => setConfirm(true)}>Not interested: delete my details</Btn> : (
          <Panel className="cr-confirm">
            <p>This deletes the match and the sky you added here, and closes the link for good.</p>
            <Btn block variant="line" busy={busy === "decline"} onClick={() => void act("decline")}>Yes, delete and close</Btn>
            <Btn variant="text" onClick={() => setConfirm(false)}>Keep it</Btn>
          </Panel>
        )}
        {err && <p className="hf-error" role="alert">{err.msg}</p>}
      </div>
    );
  } else if (!open) {
    body = (
      <div className="hf-mid f-in">
        <Caption tone="bright">Anonymous compatibility check</Caption>
        <Title size="l">{who ? <>{who} wants to check their compatibility with <em>you.</em></> : <>Someone wants to check their compatibility with <em>you.</em></>}</Title>
        <p className="yh-line" style={{ margin: 0 }}>
          {who ? "" : "They chose not to show their name. "}If you add your birth details, you both get the free kundli match: your pair type, both Chandras and a line about each of you. The score stays sealed unless one of you opens it. Your birth details are never shown to them.
        </p>
        <Btn block glyph="→" onClick={() => setOpen(true)}>Add my sky</Btn>
        <Btn variant="line" block busy={busy === "decline"} onClick={() => void act("decline")}>Not interested</Btn>
        {err && <p className="hf-error" role="alert">{err.msg}</p>}
        <Caption className="hf-notice">Free · no sign-up · you don&apos;t have to do anything · this link closes by itself after {"days" in s ? s.days : 14} days</Caption>
      </div>
    );
  } else {
    body = (
      <Panel as="form" className="hf-form f-in" onSubmit={submit} noValidate style={{ marginTop: "auto" }}>
        <div className="hf-top"><Caption tone="bright">Your birth sky</Caption><button type="button" className="f-cap" onClick={() => setOpen(false)}>Close ×</button></div>
        {skies.length > 0 && (
          <div className="ps-list" style={{ padding: 0 }} role="group" aria-label="Use a sky you made">
            {skies.map((k) => (
              <button key={k.id} type="button" className="ps-row" disabled={!!busy} onClick={() => void submit(null, k.id)}>
                <b>I&apos;m {k.nick}</b><span>{k.rashi} · use this sky →</span>
              </button>
            ))}
            <p className="f-cap" style={{ marginTop: 12 }}>Or enter your details:</p>
          </div>
        )}
        <PersonFields p={p} set={setP} who="you" err={err} idPrefix="cr" />
        {err && !err.field && <p className="hf-error" role="alert">{err.msg}</p>}
        <Btn type="submit" block glyph="→" busy={busy === "accept"}>See our match</Btn>
        {busy === "accept" && <CosmicLoader kind="match" names={[p.nick.trim() || "you", who ?? "someone"]} />}
        <Caption className="hf-notice">Nicknames only · Birth details auto-delete in 30 days</Caption>
      </Panel>
    );
  }

  return (
    <div className="f-scene">
      <SkyStage scene={{ kind: "live", place: { lat: 28.61, lon: 77.21 } }} dim={open ? 0.4 : 0.1} />
      <div className="f-scene__ui">{body}</div>
    </div>
  );
}
