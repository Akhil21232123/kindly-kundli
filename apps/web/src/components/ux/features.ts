/**
 * Feature routes for the landing grids. Prices come from lib/pricing.ts (single format: Free or ₹ amount, read
 * from TIERS). Icons are line icons from the design system (no emoji).
 */
import type { IconName } from "@/components/ds/Icon";
import { tierPrice } from "@/lib/pricing";

export const FEATURES: { href: string; icon: IconName; title: string; blurb: string; tag: string }[] = [
  { href: "/#check", icon: "partner", title: "Compatibility", blurb: "Your kundli × theirs. Free peek, full report if you want it.", tag: `Free · ${tierPrice("match")}` },
  { href: "/roast", icon: "flame", title: "Rashi Roast", blurb: "Get roasted by your own chart. Then roast a friend.", tag: tierPrice("single") },
  { href: "/decode", icon: "lifebuoy", title: "Kalesh Decoder", blurb: "Why are they like this today? The planets explain.", tag: tierPrice("single") },
  { href: "/squad", icon: "bestie", title: "Squad", blurb: "Up to 3 friends. Find the glue and the chaos agent.", tag: tierPrice("squad") },
  { href: "/daily", icon: "moon", title: "Daily Kalesh", blurb: "Free daily forecast for your moon sign.", tag: "Free" },
  { href: "/orbit", icon: "star", title: "Last Orbit", blurb: "Tap. Don't die. Daily Doomsday + Zodiac Wars.", tag: "Free game" },
  { href: "/quest", icon: "score", title: "Kalesh Quest", blurb: "60-second daily game. Your chart tilts the odds.", tag: "Free" },
];

/** Lookup by route, for rows built from pricing.MENU. */
export const FEATURE_BY_HREF = Object.fromEntries(FEATURES.map((f) => [f.href, f])) as Record<string, (typeof FEATURES)[number]>;
