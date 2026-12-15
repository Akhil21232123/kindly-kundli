"use client";
/** From your Rashi Patra: match with someone by entering their details, or by sending them your link. */
import { useLiveForm } from "@/lib/live-form";
import { CosmicLoader } from "@/components/loader/CosmicLoader";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { warm } from "@/lib/warm-client";
import { postJSON } from "@/lib/net";
import { Btn, Caption, Panel, Title } from "@/components/film";
import { emptyPerson, PersonFields, personBody, personError, RelPicker, type PersonState } from "./PersonFields";

export function AddSomeone({ id, nick, who }: { id: string; nick: string; who?: ReactNode }) {
  const router = useRouter();
  const [rel, setRel] = useState("crush");
  const [mode, setMode] = useState<"link" | "details">("link");
  const [p, setP] = useState<PersonState>(emptyPerson);
  const [err, setErr] = useState<{ field?: string; msg: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const alive = useLiveForm(() => setBusy(false));
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState("https://astroapocalypse.com");
  useEffect(() => { setOrigin(location.origin); warm("/api/pair"); }, []);
  const url = `${origin}/v/${id}?r=${rel}`;
  const msg = `Mera sky vs tera sky. Kundli match karte hain? ${url}`;

  async function submit(e: FormEvent) {
    e.preventDefault();
    const pe = personError(p, "them"); if (pe) return setErr(pe);
    setBusy(true); setErr(null);
    const r = await postJSON<{ id: string }>("/api/pair", { from: id, relationship: rel, b: personBody(p) });
    if (!r.ok) { setErr({ msg: r.error, field: typeof r.data.field === "string" ? (r.data.field as "nick") : undefined }); setBusy(false); return; }
    if (alive.current) router.push(`/check/${r.data.id}`); else setBusy(false);
  }
  async function share() {
    fetch("/api/event", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: "invite_created", props: { rel }, scanId: id }) }).catch(() => {});
    try {
      if (navigator.share) { await navigator.share({ text: msg }); return; }
      await navigator.clipboard.writeText(msg); setCopied(true); setTimeout(() => setCopied(false), 1800);
    } catch {}
  }

  return (
    <div className="add f-grain">
      <div className="add-head">
        <Link href={`/id/${id}`} className="f-cap add-back">← {nick}&apos;s sky</Link>
        {who ?? <Caption tone="bright">{nick}&apos;s sky · match</Caption>}
        <Title size="l">Who are we <em>checking?</em></Title>
      </div>
      <RelPicker value={rel} onChange={setRel} />
      <div className="add-tabs">
        <button type="button" aria-pressed={mode === "link"} onClick={() => setMode("link")}>Send them a link</button>
        <button type="button" aria-pressed={mode === "details"} onClick={() => setMode("details")}>I know their details</button>
      </div>
      {mode === "link" ? (
        <Panel className="hf-form">
          <p>They open it, rewind their own sky (free), and you both see the match. Their birth details stay private from you, and yours from them.</p>
          <p className="add-link">{url}</p>
          <Btn block glyph="↗" onClick={share}>{copied ? "Copied" : "Share the link"}</Btn>
          <a className="f-btn f-btn--line f-btn--block" href={`https://wa.me/?text=${encodeURIComponent(msg)}`} target="_blank" rel="noopener noreferrer"><span>Send on WhatsApp</span><span className="f-btn__glyph" aria-hidden="true">→</span></a>
        </Panel>
      ) : (
        <Panel as="form" className="hf-form" onSubmit={submit} noValidate>
          <PersonFields p={p} set={setP} who="them" err={err} idPrefix="them" />
          {err && !err.field && <p className="hf-error" role="alert">{err.msg}</p>}
          <Btn type="submit" block glyph="→" busy={busy}>Match our skies</Btn>
          {busy && <CosmicLoader kind="match" names={[nick, p.nick.trim() || "them"]} />}
          <Caption className="hf-notice">Only add someone who&apos;d be fine with it · Nicknames only · Auto-delete in 30 days</Caption>
        </Panel>
      )}
    </div>
  );
}
