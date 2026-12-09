import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const SITE = process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "https://astroapocalypse.com");
export const SITE_SHORT = SITE.replace(/^https?:\/\//, "");
export const BG = "linear-gradient(160deg, #18143d 0%, #2b2266 55%, #e8743b 135%)";

let cache: { logo: string; mascot: string } | null = null;
export async function cardImages() {
  if (cache) return cache;
  const load = async (f: string) => "data:image/png;base64," + (await readFile(join(process.cwd(), "public", f))).toString("base64");
  cache = { logo: await load("icon-192.png"), mascot: await load("icon-512.png") };
  return cache;
}
