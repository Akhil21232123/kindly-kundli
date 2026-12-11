"use client";

import { useState } from "react";
import { track } from "./track";

/** Share the result. The link is always the challenge link, where a friend enters only their own details. */
export default function ShareBar({ scanId, text }: { scanId: string; text: string }) {
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState<"" | "story" | "square">("");
  const link = () => `${window.location.origin}/c/${scanId}`;
  const shareText = () => `${text} Check yours with me: ${link()}`;

  async function share(fmt: "story" | "square") {
    track("share_tapped", scanId, { fmt });
    setBusy(fmt); setMsg("");
    try {
      const blob = await (await fetch(`/api/card/${scanId}?fmt=${fmt}`)).blob();
      const file = new File([blob], `astroapocalypse-${fmt}.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: shareText() });
        track("share_completed", scanId, { fmt, via: "share_sheet" });
        setMsg(fmt === "story" ? "Posted? Add the link sticker so friends can check theirs." : "Shared!");
        return;
      }
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
      track("card_downloaded", scanId, { fmt });
      setMsg("Card saved. Post it and add the link sticker (link is on the card too).");
    } catch { /* user cancelled share sheet */ } finally { setBusy(""); }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(link());
      track("invite_sent", scanId, { via: "copy" });
      setMsg("Challenge link copied. Your friend only fills in their own details.");
    } catch { setMsg(link()); }
  }

  function whatsapp() {
    track("invite_sent", scanId, { via: "whatsapp" });
    window.open(`https://wa.me/?text=${encodeURIComponent(shareText())}`, "_blank", "noopener");
  }

  return (
    <div className="space-y-3">
      <button className="btn-primary min-h-14" disabled={!!busy} onClick={() => share("story")} aria-label="Share 9 by 16 card to your story">
        {busy === "story" ? "Making your card…" : "📲 Share to Story"}
      </button>
      <div className="grid grid-cols-3 gap-2">
        <button className="btn-ghost !px-2 !text-sm" disabled={!!busy} onClick={() => share("square")} aria-label="Share square card as a post">
          {busy === "square" ? "…" : "Post 1:1"}
        </button>
        <button className="btn-ghost !px-2 !text-sm" onClick={whatsapp} aria-label="Share on WhatsApp">WhatsApp</button>
        <button className="btn-ghost !px-2 !text-sm" onClick={copy} aria-label="Copy challenge link">Copy link</button>
      </div>
      <p aria-live="polite" className="min-h-5 text-center text-sm text-lime-400">{msg}</p>
    </div>
  );
}
