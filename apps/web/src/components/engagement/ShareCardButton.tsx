"use client";

import { useState } from "react";

/** Shares a PNG card via the Web Share API (fallback: download), then credits share rewards. */
export default function ShareCardButton({ src, link, text, kind, label = "Share to Story" }: { src: string; link: string; text: string; kind: "daily" | "quest"; label?: string }) {
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function credit() {
    const r = await fetch("/api/engagement/share", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind }) });
    const j = await r.json().catch(() => ({}));
    return j.coins ? ` +${j.coins} Karma Coins.` : "";
  }

  async function share() {
    setBusy(true);
    try {
      const url = new URL(link, window.location.origin).toString();
      const blob = await (await fetch(src)).blob();
      const file = new File([blob], `astroapocalypse-${kind}.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: `${text} ${url}` });
        setMsg("Shared!" + (await credit()));
      } else {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
        setMsg("Card downloaded. Post it with the link sticker!" + (await credit()));
      }
    } catch { /* cancelled */ }
    setBusy(false);
  }

  return (
    <div className="space-y-2">
      <button className="btn-primary" disabled={busy} onClick={share}>{busy ? "Rendering card…" : label}</button>
      {msg && <p className="text-center text-sm text-haldi">{msg}</p>}
    </div>
  );
}
