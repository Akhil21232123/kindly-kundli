"use client";

import { useState } from "react";
import { Button, toast } from "@/components/ds";

/** Shares a PNG card via the Web Share API (fallback: download), then credits share rewards. Secondary by default. */
export default function ShareCardButton({ src, link, text, kind, label = "Share to Story", primary = false }: {
  src: string; link: string; text: string; kind: "daily" | "quest"; label?: string; primary?: boolean;
}) {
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
        toast("Shared!" + (await credit()), { tone: "success" });
      } else {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
        toast("Card downloaded. Post it with the link sticker." + (await credit()), { tone: "success" });
      }
    } catch { /* cancelled */ }
    setBusy(false);
  }

  return (
    <Button variant={primary ? "primary" : "secondary"} size="M" block iconLeft="instagram" iconRight={false} loading={busy} loadingLabel="Rendering card" onClick={share}>
      {label}
    </Button>
  );
}
