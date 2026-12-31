"use client";
/**
 * Vercel Web Analytics + Speed Insights (31 Dec). Cookieless. Reading ids in URLs are replaced with [id] and the
 * query string is dropped before anything is sent, so no personal page can be told apart. utm_* tags are kept.
 */
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";

const ID = /^\/(id|forecast|check|ask|decide|gift|r|s|c|v|k|roast|decode|squad|orbit\/r|orbit\/duel|group|numerology)\/(?!new$|exam$)[A-Za-z0-9_-]{4,}/;

function clean(url: string) {
  try {
    const u = new URL(url);
    const keep = new URLSearchParams();
    u.searchParams.forEach((v, k) => { if (k.startsWith("utm_")) keep.set(k, v); });
    u.pathname = u.pathname.replace(ID, "/$1/[id]");
    u.search = keep.toString();
    u.hash = "";
    return u.toString();
  } catch { return url; }
}

export function VercelAnalytics() {
  return (
    <>
      <Analytics beforeSend={(e) => ({ ...e, url: clean(e.url) })} />
      <SpeedInsights beforeSend={(e) => ({ ...e, url: clean(e.url) })} />
    </>
  );
}
