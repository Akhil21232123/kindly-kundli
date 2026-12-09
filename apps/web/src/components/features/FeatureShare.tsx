"use client";

import { useState } from "react";
import { track } from "../track";

/** Share-card + link sharing for feature pages (same behaviour as ShareBar, different URLs). */
export default function FeatureShare({ id, card, link, text, linkLabel = "Copy link" }: { id: string; card: string; link: string; text: string; linkLabel?: string }) {
  const [msg, setMsg] = useState("");
  const full = () => window.location.origin + link;

  async function share(fmt: "story" | "square") {
    track("feature_share_tapped", id, { fmt, card });
    try {
      const res = await fetch(`${card}?fmt=${fmt}`);
      if (!res.ok) { setMsg("Card isn't ready yet. Try again in a sec."); return; }
      const blob = await res.blob();
      const file = new File([blob], `astroapocalypse-${fmt}.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: `${text} ${full()}` });
        track("feature_share_completed", id, { fmt, via: "share_sheet" });
        return;
      }
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
      track("feature_card_downloaded", id, { fmt });
      setMsg("Card downloaded. Post it and add the link sticker!");
    } catch { /* share sheet cancelled */ }
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <button className="btn-primary !text-base" onClick={() => share("story")}>Share to Story</button>
        <button className="rounded-full bg-white/10 px-4 py-4 font-bold" onClick={() => share("square")}>Post (1:1)</button>
      </div>
      <CopyLink id={id} link={link} label={linkLabel} text={text} event="feature_link_copied" onDone={setMsg} />
      {msg && <p className="text-center text-sm text-haldi">{msg}</p>}
    </div>
  );
}

/** Shares (or copies) a site path. Used for "Roast a friend", "Roast back" and squad invites. */
export function CopyLink({ id, link, label, text, event, primary, onDone }: { id: string; link: string; label: string; text: string; event: string; primary?: boolean; onDone?: (m: string) => void }) {
  const [msg, setMsg] = useState("");
  async function go() {
    const url = window.location.origin + link;
    track(event, id);
    try {
      if (navigator.share && /Android|iPhone|iPad/i.test(navigator.userAgent)) { await navigator.share({ text: `${text} ${url}` }); return; }
      await navigator.clipboard.writeText(url);
      const m = "Link copied. Drop it in the group chat.";
      if (onDone) onDone(m); else setMsg(m);
    } catch { /* cancelled */ }
  }
  return (
    <div className="space-y-2">
      <button className={primary ? "btn-primary" : "w-full rounded-full border border-white/20 px-4 py-3 text-sm font-semibold"} onClick={go}>{label}</button>
      {msg && <p className="text-center text-sm text-haldi">{msg}</p>}
    </div>
  );
}
