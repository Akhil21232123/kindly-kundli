import "server-only";
import type { MatchResult } from "./astro";
import { buildReport, oneLiner, MOON_ROAST, teaser, type Mode } from "./copy";
import { q } from "./db";
import { polishVerdict } from "./llm";

export type ScanRow = {
  id: string; anon_id: string; mode: Mode; a_nick: string; b_nick: string; hide_names: boolean;
  result: MatchResult; report: ReturnType<typeof buildReport> | null; paid: boolean; created_at: string;
};

export async function getScan(id: string) {
  if (!/^[A-Za-z0-9]{6,16}$/.test(id)) return null;
  const rows = await q<ScanRow>(`select id, anon_id, mode, a_nick, b_nick, hide_names, result, report, paid, created_at from scans where id=$1`, [id]);
  return rows[0] ?? null;
}

/** Everything the FREE hook shows. Note: no exact score — only the first digit. */
export function hookView(s: ScanRow) {
  const m = s.result;
  const person = (c: typeof m.a, nick: string, k: string) => ({
    nick,
    sun: c.sun_sign_western,
    rashi: c.moon.rashi,
    nakshatra: c.moon.nakshatra,
    lagna: c.lagna?.sign ?? null,
    roast: oneLiner(c, s.id + k),
    moonRoast: MOON_ROAST[c.moon.rashi],
  });
  const score = m.guna_milan.score_100;
  return {
    id: s.id, mode: s.mode, paid: s.paid,
    a: person(m.a, s.a_nick, "a"), b: person(m.b, s.b_nick, "b"),
    scoreFirstDigit: String(score).slice(0, 1), scoreDigits: String(score).length,
    teaser: teaser(m, s.id),
    anyTimeMissing: !m.a.time_known || !m.b.time_known,
  };
}

/** Full report — only call when paid. Cached in scans.report. */
export async function fullReport(s: ScanRow) {
  if (s.report) return s.report;
  const rep = buildReport(s.result, s.mode, s.a_nick, s.b_nick, s.id);
  const polished = await polishVerdict({
    a: s.a_nick, b: s.b_nick, mode: s.mode, score36: s.result.guna_milan.total, band: s.result.guna_milan.band, template: rep.verdict,
  });
  if (polished) rep.verdict = polished;
  await q(`update scans set report=$2 where id=$1 and report is null`, [s.id, rep]);
  return rep;
}
