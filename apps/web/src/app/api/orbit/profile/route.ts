import { q } from "@/lib/db";
import { COSMETICS, TITLES, cleanName, isDefaultItem } from "@/lib/orbit/content";
import { getPlayer, unlocks } from "@/lib/orbit/server";
import { anonId, rateLimit, track } from "@/lib/server";

// POST /api/orbit/profile {name?, sign?, hidden?, equip?: {hat|trail|skin|title: id}}
export async function POST(req: Request) {
  const anon = (await anonId(true))!;
  if (!rateLimit("orbit-profile:" + anon, 20, 60_000)) return Response.json({ error: "Slow down a bit." }, { status: 429 });
  const b = (await req.json().catch(() => ({}))) as { name?: string | null; sign?: number | null; hidden?: boolean; equip?: Record<string, string> };
  const p = await getPlayer(anon);

  if (b.name !== undefined) {
    const c = cleanName(b.name);
    if (!c.ok) return Response.json({ error: c.error }, { status: 400 });
    try {
      await q(`update orbit_players set display_name=$2, updated_at=now() where anon_id=$1`, [anon, c.name]);
    } catch {
      return Response.json({ error: "That name is taken. Try another." }, { status: 409 });
    }
    if (!p.display_name) await track("orbit_name_set", { anon });
  }
  if (b.sign !== undefined) {
    const s = b.sign === null ? null : Number(b.sign);
    if (s !== null && !(Number.isInteger(s) && s >= 0 && s <= 11)) return Response.json({ error: "bad sign" }, { status: 400 });
    await q(`update orbit_players set sign=$2, updated_at=now() where anon_id=$1`, [anon, s]);
  }
  if (typeof b.hidden === "boolean") await q(`update orbit_players set hidden=$2, updated_at=now() where anon_id=$1`, [anon, b.hidden]);
  if (b.equip && typeof b.equip === "object") {
    const owned = new Set(await unlocks(anon));
    const eq = { ...p.equipped };
    for (const [slot, id] of Object.entries(b.equip)) {
      const item = slot === "title" ? TITLES.find((t) => t.id === id) : COSMETICS.find((c) => c.id === id && c.slot === slot && !c.paid);
      if (!item || !(owned.has(id) || isDefaultItem(id))) return Response.json({ error: "Not unlocked yet." }, { status: 403 });
      eq[slot] = id;
    }
    await q(`update orbit_players set equipped=$2, updated_at=now() where anon_id=$1`, [anon, eq]);
  }
  const np = await getPlayer(anon);
  return Response.json({ ok: true, player: { name: np.display_name, sign: np.sign, hidden: np.hidden, equipped: np.equipped, freezes: np.freeze_tokens } });
}
