"use client";
/** page_view on first paint of every route (PRD 01 §1.4): props route + referrer_type. No URL params or names. */
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { track } from "@/lib/analytics";

function referrerType(): string {
  try {
    if (!document.referrer) return "direct";
    const h = new URL(document.referrer).hostname;
    if (h === location.hostname) return "internal";
    if (/whatsapp|wa\.me/.test(h)) return "whatsapp";
    if (/instagram|facebook|fb\.|t\.co|twitter|x\.com|snapchat|reddit|linkedin|youtube/.test(h)) return "social";
    if (/google\.|bing\.|duckduckgo|yahoo\./.test(h)) return "search";
    return "other";
  } catch { return "other"; }
}

/** Dynamic route ids become a placeholder so the route prop never carries an id. */
const routeOf = (p: string) => p.replace(/^\/(id|forecast|check|ask|decide|gift|r|s|c|v|k|roast|decode|squad|orbit\/r|orbit\/duel|group|numerology)\/(?!new$|exam$)[A-Za-z0-9_-]{4,}/, "/$1/[id]");

export function PageView() {
  const path = usePathname();
  useEffect(() => {
    if (!path) return;
    const first = !(window as unknown as { __pv?: boolean }).__pv;
    (window as unknown as { __pv?: boolean }).__pv = true;
    track("page_view", { route: routeOf(path), referrer_type: first ? referrerType() : "internal" });
  }, [path]);
  return null;
}
