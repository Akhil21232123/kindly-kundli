import "server-only";
import type { Chart } from "@/lib/astro";
import { q } from "@/lib/db";
import { polishRoastLines } from "./llm";
import { ID_RE } from "./input";
import { buildPack, freeLine, type Intensity, type RoastPack } from "./roastCopy";

export type RoastRow = {
  id: string; anon_id: string; nick: string; subject: "self" | "friend"; intensity: Intensity;
  chart: Chart; pack: RoastPack | null; from_id: string | null; paid: boolean; created_at: string;
};

export async function getRoast(id: string) {
  if (!ID_RE.test(id)) return null;
  const rows = await q<RoastRow>(
    `select id, anon_id, nick, subject, intensity, chart, pack, from_id, paid, created_at from roasts where id=$1`, [id]);
  return rows[0] ?? null;
}

/** Only the nickname of the roast that sent a friend link (never their chart or birth data). */
export async function fromNick(id: string | null | undefined) {
  if (!id || !ID_RE.test(id)) return null;
  const rows = await q<{ id: string; nick: string }>(`select id, nick from roasts where id=$1`, [id]);
  return rows[0] ?? null;
}

/** Everything the FREE view shows. */
export function roastFree(r: RoastRow) {
  const c = r.chart;
  return {
    id: r.id, nick: r.nick, intensity: r.intensity, paid: r.paid,
    sun: c.sun_sign_western, rashi: c.moon.rashi, nakshatra: c.moon.nakshatra, lagna: c.lagna?.sign ?? null,
    line: freeLine(c, r.intensity, r.id),
  };
}

/** PAID pack: only call when paid. Cached in roasts.pack. */
export async function roastPack(r: RoastRow): Promise<RoastPack> {
  if (r.pack) return r.pack;
  const pack = buildPack(r.chart, r.intensity, r.id);
  const polished = await polishRoastLines({
    sun: r.chart.sun_sign_western, moon_rashi: r.chart.moon.rashi, nakshatra: r.chart.moon.nakshatra,
    lagna: r.chart.lagna?.sign ?? null, intensity: r.intensity, lines: pack.lines.slice(1).map((l) => l.text),
  });
  // line 1 is the free line the user already saw: keep it verbatim
  if (polished) polished.forEach((t, i) => (pack.lines[i + 1].text = t));
  await q(`update roasts set pack=$2 where id=$1 and pack is null`, [r.id, pack]);
  return pack;
}
