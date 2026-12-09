import { recordAction } from "@/lib/engagement/progress";
import { anonId, rateLimit, track } from "@/lib/server";

export async function POST() {
  const anon = (await anonId(true))!;
  if (!rateLimit("checkin:" + anon, 10, 60_000)) return Response.json({ error: "Slow down." }, { status: 429 });
  const r = await recordAction(anon, "daily_checkin");
  if (!r.already) await track("daily_checkin", { anon, props: { streak: r.streak } });
  return Response.json(r);
}
