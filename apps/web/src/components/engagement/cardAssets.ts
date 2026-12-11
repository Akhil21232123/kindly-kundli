import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { P } from "@/lib/palette";

export const SITE = process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "https://astroapocalypse.com");
export const SITE_SHORT = SITE.replace(/^https?:\/\//, "");
/** Flat midnight canvas (next/og can't read CSS vars; values come from lib/palette). */
export const BG = P.canvas;
export { P };

let cache: { logo: string; mascot: string } | null = null;
export async function cardImages() {
  if (cache) return cache;
  const load = async (f: string) => "data:image/svg+xml;base64," + (await readFile(join(process.cwd(), "public", "mascot", f))).toString("base64");
  cache = { logo: await load("mark.svg"), mascot: await load("pose-01.svg") };
  return cache;
}
