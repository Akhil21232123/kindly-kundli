import { recordAction } from "@/lib/engagement/progress";
import { anonId, rateLimit, track } from "@/lib/server";

// Called when a daily/quest card is shared. Coins capped at 2 shares/day inside recordAction.
export async function POST(req: Request) {
  const anon = (await anonId(true))!;
  if (!rateLimit("eshare:" + anon, 20, 60_000)) return Response.json({ error: "Slow down." }, { status: 429 });
  const b = (await req.json().catch(() => ({}))) as { kind?: string };
  const kind = b.kind === "quest" ? "quest" : "daily";
  await track("share_completed", { anon, props: { kind } });
  return Response.json(await recordAction(anon, "share_card", { kind }));
}
