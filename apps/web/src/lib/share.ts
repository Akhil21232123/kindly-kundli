"use client";
import { useEffect, useState } from "react";
/**
 * Sharing helpers (client). Every share link carries the sharer's invite code when they're signed in (?ref=, read by
 * src/proxy.ts), so a friend who buys gives both people a free match (lib/referral.ts).
 */
export function withRef(path: string, ref: string | null | undefined): string {
  const u = new URL(path, location.origin);
  if (ref) u.searchParams.set("ref", ref);
  return u.toString();
}

/** Full share URL (with ?ref=) once mounted; the relative path during server render (no `location` there). */
export function useShareUrl(path: string, ref: string | null | undefined): string {
  const [u, setU] = useState(path);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setU(withRef(path, ref)); }, [path, ref]);
  return u;
}

export const waLink = (text: string, url: string) => `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`;

/**
 * Share a PNG card (Instagram/WhatsApp Stories via the Web Share API, with the link in the text). Where files can't be
 * shared (desktop), the card downloads and the link is copied. Returns what happened.
 */
const cards = new Map<string, Promise<Blob | null>>();
const getCard = (src: string) => {
  let p = cards.get(src);
  if (!p) {
    p = fetch(src).then((r) => (r.ok ? r.blob() : null)).catch(() => null);
    cards.set(src, p);
    void p.then((b) => { if (!b) cards.delete(src); });
  }
  return p;
};
/**
 * Phones only (file sharing supported): render the card ahead of the tap. iOS drops the share sheet if the tap has to
 * wait for a slow fetch, so the tap should find the card ready.
 */
export function prefetchCard(src: string) {
  try {
    if (!navigator.canShare?.({ files: [new File([""], "x.png", { type: "image/png" })] })) return;
  } catch { return; }
  const idle = (window as Window & { requestIdleCallback?: (f: () => void) => number }).requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 1200));
  idle(() => void getCard(src));
}

export async function shareImage(src: string, url: string, text: string, name: string): Promise<"shared" | "saved" | "cancelled" | "failed"> {
  try {
    const blob = await getCard(src);
    if (!blob) return "failed";
    const file = new File([blob], `${name}.png`, { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], text: `${text} ${url}` }); return "shared"; }
      catch (e) { if ((e as Error)?.name === "AbortError") return "cancelled"; }
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    try { await navigator.clipboard.writeText(url); } catch { /* clipboard blocked: the card is still saved */ }
    return "saved";
  } catch { return "failed"; }
}
