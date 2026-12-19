"use client";
/** Gift a year ahead: start (optional "from" name), the buyer's share step, and the friend's "Open my gift". */
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Btn, Field } from "@/components/film";
import { CosmicLoader } from "@/components/loader/CosmicLoader";
import { toast } from "@/components/ds";
import { track } from "@/lib/analytics";
import { postJSON } from "@/lib/net";
import { useShareUrl, waLink } from "@/lib/share";
import { useAccount } from "@/lib/use-signup-gate";
import "./share.css";

export function GiftStart() {
  const router = useRouter();
  const [from, setFrom] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  async function go() {
    setBusy(true); setErr(null);
    const r = await postJSON<{ id: string }>("/api/gift", { from: from.trim() || undefined }, "Couldn't start the gift. Try again.");
    if (!r.ok) { setErr(r.error); setBusy(false); return; }
    router.push(`/gift/${r.data.id}`);
  }
  return (
    <form className="gf-box" onSubmit={(e) => { e.preventDefault(); void go(); }}>
      <Field label="From (optional)" htmlFor="gf-from" hint="Shown to your friend when they open it. Leave empty to stay a mystery." error={err}>
        <input id="gf-from" className="f-input" value={from} maxLength={24} autoComplete="nickname" placeholder="e.g. Riya" onChange={(e) => setFrom(e.target.value)} />
      </Field>
      <Btn type="submit" block glyph="→" busy={busy}>Continue to pay</Btn>
      {busy && <CosmicLoader kind="page" label="Wrapping your gift" />}
    </form>
  );
}

export function GiftShare({ id, from }: { id: string; from: string | null }) {
  const a = useAccount();
  const [copied, setCopied] = useState(false);
  const ref = a?.user ? a.ref ?? null : null;
  const link = useShareUrl(`/gift/${id}`, ref);
  const url = () => link;
  const text = `${from ? `${from} here. ` : ""}I got you your full year ahead on AstroApocalypse: twelve months from your own birth chart, by Gochar and Dasha. Open it:`;
  async function share() {
    track("gift_share", { channel: "native" });
    try { if (navigator.share) { await navigator.share({ title: "A year ahead, for you", text, url: url() }); return; } }
    catch (e) { if ((e as Error)?.name === "AbortError") return; }
    await copy();
  }
  async function copy() {
    track("gift_share", { channel: "copy" });
    try { await navigator.clipboard.writeText(url()); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { toast(url()); }
  }
  return (
    <div className="sk">
      <p className="rf-link"><b>{`${link.startsWith("/") ? "" : link.replace(/^https?:\/\/([^/]+).*/, "$1")}/gift/${id}`}</b></p>
      <div className="sk-row">
        <Btn block glyph="↗" onClick={share} className="sk-story">Send the gift</Btn>
        <a className="f-btn f-btn--line" href={waLink(text, link)} target="_blank" rel="noopener noreferrer"
          onClick={() => track("gift_share", { channel: "whatsapp" })}><span>WhatsApp</span></a>
        <button type="button" className="f-btn f-btn--text sk-copy" onClick={copy}><span>{copied ? "Copied" : "Copy link"}</span></button>
      </div>
    </div>
  );
}

export function GiftOpen({ id }: { id: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  async function go() {
    setBusy(true); setErr(null);
    const r = await postJSON<{ next: string }>(`/api/gift/${id}/open`, {}, "Couldn't open the gift. Try again.");
    if (!r.ok) { setErr(r.error); setBusy(false); return; }
    toast("Gift saved on this phone. The year ahead you make next opens in full.", { tone: "success" });
    router.push(r.data.next);
  }
  return (
    <>
      <Btn block glyph="→" busy={busy} onClick={go}>Open my gift</Btn>
      {err && <p className="hf-error" role="alert">{err}</p>}
      {busy && <CosmicLoader kind="page" label="Unwrapping your year ahead" />}
    </>
  );
}
