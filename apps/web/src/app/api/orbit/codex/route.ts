import { connection } from "next/server";
import { q } from "@/lib/db";
import { OBITUARIES } from "@/lib/orbit/obituaries";
import { getPlayer, lifetime, unlocks } from "@/lib/orbit/server";
import { anonId } from "@/lib/server";

// GET /api/orbit/codex -> discovered obituaries (texts only for found ones), unlocks, lifetime stats.
export async function GET() {
  await connection(); // per-request (reads cookies / live counts); never prerendered
  const anon = (await anonId(true))!;
  const [found, items, life, p] = await Promise.all([
    q<{ obit_id: number }>(`select obit_id from orbit_codex where anon_id=$1`, [anon]),
    unlocks(anon), lifetime(anon), getPlayer(anon),
  ]);
  const have = new Set(found.map((r) => r.obit_id));
  return Response.json({
    codex: OBITUARIES.map((o) => (have.has(o.id) ? o : { id: o.id, rarity: o.rarity, kind: o.kind, text: null })),
    unlocks: items, life,
    player: { name: p.display_name, sign: p.sign, hidden: p.hidden, equipped: p.equipped, freezes: p.freeze_tokens },
  }, { headers: { "cache-control": "no-store" } });
}
