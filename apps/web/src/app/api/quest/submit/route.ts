import { q } from "@/lib/db";
import { recordAction } from "@/lib/engagement/progress";
import { scoreRun } from "@/lib/engagement/quest";
import { NONCE_RE, planFor } from "@/lib/engagement/questServer";
import { todayIST } from "@/lib/engagement/time";
import { anonId, rateLimit, shortId, track } from "@/lib/server";

// Score is computed HERE from the choice list; the client never sends a score.
export async function POST(req: Request) {
  const anon = (await anonId(true))!;
  if (!rateLimit("qsub:" + anon, 30, 60_000)) return Response.json({ error: "Slow down." }, { status: 429 });
  const b = (await req.json().catch(() => ({}))) as { day?: unknown; nonce?: unknown; choices?: unknown; vs?: unknown };
  const day = todayIST();
  if (b.day !== day) return Response.json({ error: "New day, new transits. Reload the quest." }, { status: 409 });
  const practice = b.nonce != null;
  if (practice && (typeof b.nonce !== "string" || !NONCE_RE.test(b.nonce))) return Response.json({ error: "Bad run." }, { status: 400 });

  const plan = await planFor(anon, day, practice ? (b.nonce as string) : null);
  const res = scoreRun(plan, b.choices);
  if (!res) return Response.json({ error: "Those choices don't match this run." }, { status: 400 });

  const vs = typeof b.vs === "string" && /^[A-Za-z0-9]{6,16}$/.test(b.vs) ? b.vs : null;
  const id = shortId(8);
  if (practice) {
    await q(`insert into quest_runs(id, anon_id, day, practice, choices, score, title, vs_run) values ($1,$2,$3,true,$4,$5,$6,$7)`,
      [id, anon, day, JSON.stringify(b.choices), res.score, res.title, vs]);
    await recordAction(anon, "quest_practice");
    return Response.json({ id, practice: true, ...res });
  }
  const ins = await q<{ id: string }>(
    `insert into quest_runs(id, anon_id, day, practice, choices, score, title, vs_run) values ($1,$2,$3,false,$4,$5,$6,$7)
     on conflict (anon_id, day) where not practice do nothing returning id`,
    [id, anon, day, JSON.stringify(b.choices), res.score, res.title, vs]);
  if (!ins.length) {
    const prev = await q<{ id: string; score: number; title: string }>(`select id, score, title from quest_runs where anon_id=$1 and day=$2 and not practice`, [anon, day]);
    return Response.json({ error: "Today's scored run is done. Practice runs are unlimited!", ...prev[0] }, { status: 409 });
  }
  const reward = await recordAction(anon, "quest_complete", { id, score: res.score });
  await track("quest_completed", { anon, props: { score: res.score, vs: !!vs } });
  return Response.json({ id, practice: false, ...res, reward });
}
