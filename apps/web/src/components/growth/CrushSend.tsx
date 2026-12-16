"use client";
/**
 * On your own sky: "Check with someone anonymously". Makes a link you send yourself (we never read contacts). The
 * other person sees "Someone wants to check their compatibility with you"; your name shows only if you tick the box
 * (off by default) or reveal it later. Lists your links with what happened, honestly (no "seen" tracking).
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Btn, Caption } from "@/components/film";
import { Checkbox } from "@/components/ds/Checkbox";
import { toast } from "@/components/ds";
import { postJSON } from "@/lib/net";
import "./growth.css";
import { waLink } from "@/lib/share";
import type { MyCrush } from "@/lib/crush";

const TEXT = "Someone wants to check their kundli compatibility with you. Free, and you can say Not interested:";

export function CrushSend({ from, items, perDay }: { from: string; items: MyCrush[]; perDay: number }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reveal, setReveal] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [link, setLink] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function make() {
    setBusy("make"); setErr(null);
    const r = await postJSON<{ path: string }>("/api/crush", { from, reveal }, "Couldn't make the link. Try again.");
    setBusy(null);
    if (!r.ok) return setErr(r.error);
    setLink(new URL(r.data.path, location.origin).toString());
    router.refresh();
  }
  async function share(url: string) {
    try {
      if (navigator.share) { await navigator.share({ text: TEXT, url }); return; }
      await navigator.clipboard.writeText(url); toast("Link copied.", { tone: "success" });
    } catch { /* cancelled */ }
  }
  async function doReveal(id: string) {
    setBusy(id); setErr(null);
    const r = await postJSON(`/api/crush/${id}`, { action: "reveal" });
    setBusy(null);
    if (!r.ok) return setErr(r.error);
    router.refresh();
  }

  return (
    <section className="cr-send" id="anon" aria-labelledby="cr-t">
      {!open ? <Btn variant="line" block glyph="?" onClick={() => setOpen(true)}>Check with someone anonymously</Btn> : (
        <div className="cr-box">
          <h2 id="cr-t" className="f-title f-title--s">Check with someone anonymously</h2>
          <p className="cr-p">You get a link to send yourself. They see &ldquo;Someone wants to check their compatibility with you&rdquo;, add their birth details if they want to, and you both get the free match. They can tap Not interested, which closes it and deletes what they added.</p>
          {!link ? <>
            <Checkbox checked={reveal} onChange={setReveal}>Show my name ({"it's"} hidden unless you tick this; you can also reveal it later)</Checkbox>
            <Btn block glyph="→" busy={busy === "make"} onClick={() => void make()}>Make my link</Btn>
            <Caption>Only send it to someone you know. Up to {perDay} links a day.</Caption>
          </> : <>
            <p className="cr-link" aria-label="Your link">{link}</p>
            <div className="sk-row">
              <Btn block glyph="↗" onClick={() => void share(link)}>Send the link</Btn>
              <a className="f-btn f-btn--line" href={waLink(TEXT, link)} target="_blank" rel="noopener noreferrer"><span>WhatsApp</span></a>
            </div>
            <Btn variant="text" onClick={() => { setLink(null); setReveal(false); }}>Make another</Btn>
          </>}
          {err && <p className="hf-error" role="alert">{err}</p>}
        </div>
      )}
      {items.length > 0 && (
        <div className="cr-list">
          <Caption>Your anonymous links</Caption>
          {items.map((c) => (
            <div key={c.id} className="me-row cr-row">
              <b>{c.status === "matched" ? `Matched with ${c.toNick ?? "them"}` : c.status === "declined" ? "Closed by them" : c.expired ? "Ran out, not answered" : "Waiting for an answer"}</b>
              <span>
                {c.status === "matched" && c.checkId && <Link href={`/check/${c.checkId}`}>Open the match →</Link>}
                {c.status !== "declined" && !c.expired && (c.reveal ? " · your name is shown" : <>
                  {c.asked && " · they'd like to know who you are"}
                  {" · "}<button type="button" className="cr-reveal" disabled={busy === c.id} onClick={() => void doReveal(c.id)}>{busy === c.id ? "Revealing…" : "Reveal my name"}</button>
                </>)}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
