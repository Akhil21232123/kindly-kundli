import "server-only";
/**
 * Server-side real-sky renderer for share images: projects the catalogue stars, constellation lines and the given
 * bodies with the same maths as <SkyStage> and returns an SVG data URI that next/og draws as one <img>.
 */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { altaz, bvColor, camera, project, RAD } from "@/components/sky/sky-math";

type Data = { stars: [number, number, number, number][]; lines: [number, number][][] };
let data: Promise<Data> | null = null;
const load = () => (data ??= readFile(join(process.cwd(), "public", "sky", "sky-lite.json"), "utf8").then((s) => JSON.parse(s) as Data));

export type OgBody = { ra: number; dec: number; tone: "bone" | "brass"; big?: boolean };

/** Camera aimed at the mean direction of `focus` bodies (or high overhead), wide field. */
export async function skySvg(o: { lat: number; lst: number; bodies: OgBody[]; w: number; h: number; fov?: number }): Promise<string> {
  const D = await load();
  const focus = o.bodies.filter((b) => b.big);
  let az = 180, alt = 55;
  if (focus.length) {
    const v = focus.map((b) => altaz(b.ra, b.dec, o.lst, o.lat));
    const x = v.reduce((s, q) => s + q[0], 0), y = v.reduce((s, q) => s + q[1], 0), z = v.reduce((s, q) => s + q[2], 0);
    az = (Math.atan2(x, y) / RAD + 360) % 360; alt = Math.asin(z / Math.hypot(x, y, z)) / RAD;
  }
  const cam = camera(az, alt, o.fov ?? 110, o.w, o.h, 0.5);
  const P = (ra: number, dec: number) => project(altaz(ra, dec, o.lst, o.lat), cam);
  const parts: string[] = [`<rect width="${o.w}" height="${o.h}" fill="#04050A"/>`];
  for (const l of D.lines) {
    const pts = l.map((q) => P(q[0], q[1]));
    if (pts.some((p) => !p)) continue;
    parts.push(`<polyline points="${pts.map((p) => `${p![0].toFixed(1)},${p![1].toFixed(1)}`).join(" ")}" fill="none" stroke="rgba(237,233,225,.13)" stroke-width="1"/>`);
  }
  for (const s of D.stars) {
    const p = P(s[0], s[1]); if (!p || p[0] < 0 || p[0] > o.w || p[1] < 0 || p[1] > o.h) continue;
    const c = bvColor(s[3]), r = Math.max(0.6, (5.2 - s[2]) * 0.75), a = Math.min(1, (6 - s[2]) / 4.5);
    parts.push(`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${r.toFixed(2)}" fill="rgb(${c})" fill-opacity="${a.toFixed(2)}"/>`);
  }
  for (const b of o.bodies) {
    const p = P(b.ra, b.dec); if (!p) continue;
    const col = b.tone === "brass" ? "#D8B56A" : "#F5F3EC";
    if (b.big) parts.push(`<circle cx="${p[0]}" cy="${p[1]}" r="26" fill="none" stroke="${col}" stroke-opacity=".4"/><circle cx="${p[0]}" cy="${p[1]}" r="13" fill="${col}"/>`);
    else parts.push(`<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="${col}"/>`);
  }
  parts.push(`<rect width="${o.w}" height="${o.h}" fill="url(#v)"/>`);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${o.w}" height="${o.h}" viewBox="0 0 ${o.w} ${o.h}"><defs><radialGradient id="v" cx="50%" cy="50%" r="70%"><stop offset="55%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity=".65"/></radialGradient></defs>${parts.join("")}</svg>`;
  return "data:image/svg+xml;base64," + Buffer.from(svg).toString("base64");
}

let fonts: Promise<{ name: string; data: Buffer; weight: 400 | 500; style: "normal" | "italic" }[]> | null = null;
export const ogFonts = () => (fonts ??= Promise.all([
  ["Bodoni", "bodoni-500.woff", 500, "normal"], ["Bodoni", "bodoni-400i.woff", 400, "italic"],
  ["PlexMono", "plexmono-500.woff", 500, "normal"], ["PlexSans", "plexsans-400.woff", 400, "normal"],
].map(async ([name, f, weight, style]) => ({ name: name as string, data: await readFile(join(process.cwd(), "src", "fonts", "og", f as string)), weight: weight as 400 | 500, style: style as "normal" | "italic" }))));
