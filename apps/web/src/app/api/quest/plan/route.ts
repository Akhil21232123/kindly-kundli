import { planFor } from "@/lib/engagement/questServer";
import { todayIST } from "@/lib/engagement/time";
import { anonId, rateLimit, shortId } from "@/lib/server";

// GET /api/quest/plan?practice=1 -> a fresh practice run. (The scored run's plan is rendered by /quest.)
export async function GET(req: Request) {
  const anon = (await anonId(true))!;
  if (!rateLimit("qplan:" + anon, 30, 60_000)) return Response.json({ error: "Slow down." }, { status: 429 });
  const practice = new URL(req.url).searchParams.get("practice") === "1";
  const nonce = practice ? shortId(10) : null;
  try {
    return Response.json({ nonce, plan: await planFor(anon, todayIST(), nonce) });
  } catch {
    return Response.json({ error: "The stars are buffering." }, { status: 502 });
  }
}
