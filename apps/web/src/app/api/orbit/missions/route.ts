import { connection } from "next/server";
import crypto from "node:crypto";
import { q } from "@/lib/db";
import { earnCoins } from "@/lib/engagement/coins";
import { COSMETICS, CRATE_ODDS } from "@/lib/orbit/content";
import { getPlayer, missionState, unlocks } from "@/lib/orbit/server";
import { anonId, rateLimit, track } from "@/lib/server";

// GET -> today's missions. POST -> open today's free reward crate (all 3 done). Odds are public (CRATE_ODDS).
export async function GET() {
  await connection(); // per-request (reads cookies / live counts); never prerendered
  const anon = (await anonId(true))!;
  return Response.json(await missionState(anon), { headers: { "cache-control": "no-store" } });
}

export async function POST() {
  const anon = (await anonId(true))!;
  if (!rateLimit("orbit-claim:" + anon, 10, 60_000)) return Response.json({ error: "slow down" }, { status: 429 });
  const m = await missionState(anon);
  if (!m.allDone) return Response.json({ error: "Finish all 3 missions first." }, { status: 400 });
  if (m.claimed) return Response.json({ ok: true, reward: m.claimed, already: true });

  const player = await getPlayer(anon);
  const owned = new Set(await unlocks(anon));
  const crateItems = COSMETICS.filter((c) => c.crate && !owned.has(c.id));
  let roll = crypto.randomInt(0, 10_000) / 10_000;
  let pick: string = CRATE_ODDS[CRATE_ODDS.length - 1].id;
  for (const o of CRATE_ODDS) { if (roll < o.p) { pick = o.id; break; } roll -= o.p; }
  // Fall through to something useful if the rolled reward isn't available.
  if (pick === "freeze" && player.freeze_tokens >= 3) pick = crateItems.length ? "cosmetic" : "coins";
  if (pick === "cosmetic" && !crateItems.length) pick = "coins";

  let reward: { type: string; label: string; item?: string };
  if (pick === "freeze") reward = { type: "freeze", label: "+1 Streak Freeze" };
  else if (pick === "cosmetic") {
    const c = crateItems[crypto.randomInt(0, crateItems.length)];
    reward = { type: "cosmetic", label: c.name, item: c.id };
  } else reward = { type: "coins", label: "5 Karma Coins" };

  const ins = await q(`insert into orbit_mission_claims (anon_id, day, reward) values ($1,$2,$3) on conflict do nothing returning 1`, [anon, m.day, reward]);
  if (!ins.length) return Response.json({ ok: true, reward: (await missionState(anon)).claimed, already: true });
  if (reward.type === "freeze") await q(`update orbit_players set freeze_tokens = least(3, freeze_tokens + 1) where anon_id=$1`, [anon]);
  if (reward.type === "cosmetic") await q(`insert into orbit_unlocks (anon_id, item) values ($1,$2) on conflict do nothing`, [anon, reward.item]);
  if (reward.type === "coins") {
    const ok = await earnCoins(anon, 5, "orbit_crate", `orbit_crate:${anon}:${m.day}`).catch(() => false);
    if (!ok) reward.label = "5 Karma Coins (today's coin cap was already hit, so 0 landed)";
  }
  await track("orbit_crate_open", { anon, props: { reward: reward.type } });
  return Response.json({ ok: true, reward });
}
