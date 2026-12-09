"use client";

import { useState } from "react";
import { track } from "./track";

export default function ShareBar({ scanId, text }: { scanId: string; text: string }) {
  const [msg, setMsg] = useState("");
  const link = () => `${window.location.origin}/s/${scanId}?ref=${scanId}`;

  async function share(fmt: "story" | "square") {
    track("share_tapped", scanId, { fmt });
    try {
      const blob = await (await fetch(`/api/card/${scanId}?fmt=${fmt}`)).blob();
      const file = new File([blob], `astroapocalypse-${fmt}.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: `${text} Check yours: ${link()}` });
        track("share_completed", scanId, { fmt, via: "share_sheet" });
        return;
      }
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
      track("card_downloaded", scanId, { fmt });
      setMsg("Card downloaded. Post it and add the link sticker!");
    } catch { /* user cancelled share sheet */ }
  }

  async function copy() {
    await navigator.clipboard.writeText(link());
    track("invite_sent", scanId, { via: "copy" });
    setMsg("Link copied. Send it to the group chat.");
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <button className="btn-primary !text-base" onClick={() => share("story")}>Share to Story</button>
        <button className="rounded-full bg-white/10 px-4 py-4 font-bold" onClick={() => share("square")}>Post (1:1)</button>
      </div>
      <button className="w-full rounded-full border border-white/20 px-4 py-3 text-sm font-semibold" onClick={copy}>Copy challenge link</button>
      {msg && <p className="text-center text-sm text-haldi">{msg}</p>}
    </div>
  );
}
