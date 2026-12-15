"use client";
/**
 * One share row for every result: story card (9:16 PNG, Instagram / WhatsApp status), WhatsApp, copy link.
 * The link carries the sharer's invite code when signed in. Cards never carry birth date, time, city or degrees.
 */
import { useEffect, useState } from "react";
import { Caption } from "@/components/film";
import { toast } from "@/components/ds";
import { track } from "@/lib/analytics";
import { prefetchCard, shareImage, useShareUrl, waLink } from "@/lib/share";
import { useAccount } from "@/lib/use-signup-gate";
import "./share.css";

export function ShareKit({ card, path, text, surface, title, waLabel = "WhatsApp", id, quiet }: {
  /** story PNG route (relative) */ card: string;
  /** page the link opens (relative) */ path: string;
  text: string; surface: string; title?: string; waLabel?: string; id?: string; /** secondary styling */ quiet?: boolean;
}) {
  const a = useAccount();
  const [busy, setBusy] = useState(false);
  const ref = a?.user ? a.ref ?? null : null;
  const link = useShareUrl(path, ref);
  const url = () => link;
  const cardSrc = ref ? `${card}${card.includes("?") ? "&" : "?"}ref=${ref}` : card;
  useEffect(() => { prefetchCard(cardSrc); }, [cardSrc]);

  async function story() {
    track("share_click", { surface, channel: "story" }, id);
    setBusy(true);
    const r = await shareImage(cardSrc, url(), text, `astroapocalypse-${surface}`);
    setBusy(false);
    if (r === "saved") toast("Card saved and link copied. Post the card, add the link sticker.", { tone: "success" });
    else if (r === "failed") toast("Couldn't make the card. Try again.", { tone: "error" });
  }
  async function copy() {
    track("share_click", { surface, channel: "copy" }, id);
    try { await navigator.clipboard.writeText(url()); toast("Link copied.", { tone: "success" }); } catch { toast(url()); }
  }
  return (
    <div className="sk" data-share={surface}>
      {title && <Caption>{title}</Caption>}
      <div className="sk-row">
        <button type="button" className={`f-btn ${quiet ? "f-btn--line" : "f-btn--solid"} sk-story`} onClick={story} aria-busy={busy || undefined} disabled={busy}>
          <span>{busy ? "Making your card…" : "Share to Story"}</span><span className="f-btn__glyph" aria-hidden="true">{busy ? "…" : "↗"}</span>
        </button>
        <a className="f-btn f-btn--line" href={waLink(text, link)} target="_blank" rel="noopener noreferrer"
          onClick={() => { track("share_click", { surface, channel: "whatsapp" }, id); }}><span>{waLabel}</span></a>
        <button type="button" className="f-btn f-btn--text sk-copy" onClick={copy}><span>Copy link</span></button>
      </div>
    </div>
  );
}
