"use client";
/**
 * Share-card + link sharing for the extras (same behaviour as the old FeatureShare/CopyLink, DS look).
 * Secondary buttons by default: the page's single gradient button lives elsewhere.
 */
import { useEffect, useState } from "react";
import { Button, toast, useFinePointer, type IconName } from "@/components/ds";
import { track } from "@/lib/analytics";

export function ShareCardActions({ id, card, link, text, linkLabel = "Copy link", primary = false }: {
  id: string; card: string; link: string; text: string; linkLabel?: string; primary?: boolean;
}) {
  const [busy, setBusy] = useState<"story" | "square" | null>(null);
  const full = () => window.location.origin + link;

  async function share(fmt: "story" | "square") {
    setBusy(fmt);
    track("feature_share_tapped", { fmt, card }, id);
    try {
      const res = await fetch(`${card}?fmt=${fmt}`);
      if (!res.ok) { toast("The card isn't ready yet. Try again in a second.", { tone: "error" }); return; }
      const blob = await res.blob();
      const file = new File([blob], `astroapocalypse-${fmt}.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: `${text} ${full()}` });
        track("feature_share_completed", { fmt, via: "share_sheet" }, id);
        return;
      }
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
      track("feature_card_downloaded", { fmt }, id);
      toast("Card downloaded. Post it and add the link sticker.");
    } catch { /* share sheet cancelled */ } finally { setBusy(null); }
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-3">
        <Button variant={primary ? "primary" : "secondary"} size="M" block iconLeft="instagram" iconRight={false}
          loading={busy === "story"} loadingLabel="Rendering card" onClick={() => share("story")}>Share to Story</Button>
        <Button variant="secondary" block iconLeft="share" loading={busy === "square"} loadingLabel="Rendering card" onClick={() => share("square")}>Post (1:1)</Button>
      </div>
      <CopyLink id={id} link={link} label={linkLabel} text={text} event="feature_link_copied" />
    </div>
  );
}

/** Shares (mobile share sheet) or copies a site path. */
export function CopyLink({ id, link, label, text, event, primary = false, icon = "copy", block = true }: {
  id?: string; link: string; label: string; text: string; event: string; primary?: boolean; icon?: IconName; block?: boolean;
}) {
  const mobile = !useFinePointer();
  async function go() {
    const url = window.location.origin + link;
    track(event, {}, id);
    try {
      if (/Android|iPhone|iPad/i.test(navigator.userAgent) && navigator.share) { await navigator.share({ text: `${text} ${url}` }); return; }
      await navigator.clipboard.writeText(url);
      toast("Link copied. Drop it in the group chat.", { tone: "success" });
    } catch { /* cancelled */ }
  }
  return (
    <Button variant={primary ? "primary" : "secondary"} size="M" block={block} iconLeft={mobile ? "whatsapp" : icon} iconRight={primary ? undefined : false} onClick={go}>
      {label}
    </Button>
  );
}

/** Fires a view event once. */
export function Viewed({ name, id, props }: { name: string; id?: string; props?: Record<string, string | number | boolean | null> }) {
  useEffect(() => track(name, props ?? {}, id), [name, id]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
