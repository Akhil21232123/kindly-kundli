import "server-only";
import type { PersonInput } from "@/lib/astro";
import { q } from "@/lib/db";
import { anonId } from "@/lib/server";
import type { KaleshResult } from "./astro";
import { buildDecode, kaleshCause, type ChipId, type DecodeReport } from "./decodeCopy";
import { ID_RE } from "./input";

export type DecodeRow = {
  id: string; anon_id: string; scan_id: string | null; a_nick: string; b_nick: string;
  chips: ChipId[]; result: KaleshResult; report: DecodeReport | null; paid: boolean; created_at: string;
};

export async function getDecode(id: string) {
  if (!ID_RE.test(id)) return null;
  const rows = await q<DecodeRow>(
    `select id, anon_id, scan_id, a_nick, b_nick, chips, result, report, paid, created_at from decodes where id=$1`, [id]);
  return rows[0] ?? null;
}

/** A scan the current visitor created (anon cookie must match). Returns nicknames + inputs (server only). */
export async function ownScan(scanId: string | null | undefined) {
  if (!scanId || !ID_RE.test(scanId)) return null;
  const anon = await anonId(false);
  if (!anon) return null;
  const rows = await q<{ id: string; a_nick: string; b_nick: string; a_input: PersonInput | Record<string, never>; b_input: PersonInput | Record<string, never> }>(
    `select id, a_nick, b_nick, a_input, b_input from scans where id=$1 and anon_id=$2`, [scanId, anon]);
  const s = rows[0];
  if (!s || !("birth_date" in s.a_input) || !("birth_date" in s.b_input)) return null; // purged inputs can't be reused
  return s as { id: string; a_nick: string; b_nick: string; a_input: PersonInput; b_input: PersonInput };
}

export const decodeFree = (d: DecodeRow) => ({ cause: kaleshCause(d.result, d.b_nick) });

export async function decodeReport(d: DecodeRow) {
  if (d.report) return d.report;
  const rep = buildDecode(d.result, d.chips, d.id);
  await q(`update decodes set report=$2 where id=$1 and report is null`, [d.id, rep]);
  return rep;
}
