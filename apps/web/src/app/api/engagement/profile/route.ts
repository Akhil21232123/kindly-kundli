import { z } from "zod";
import { chartFromBirth, saveChartProfile, savePickedRashi } from "@/lib/engagement/server";
import { anonId, rateLimit } from "@/lib/server";

const Body = z.union([
  z.object({ pick: z.number().int().min(0).max(11) }),
  z.object({ birth: z.object({
    birth_date: z.iso.date(),
    birth_time: z.string().regex(/^\d{2}:\d{2}$/).nullable(),
    place_id: z.number().int().positive(),
  }) }),
]);

// Sets the user's moon rashi for daily/quest. Birth details are used once to compute the chart and
// are NOT stored: only sign / nakshatra indexes are kept.
export async function POST(req: Request) {
  const anon = (await anonId(true))!;
  if (!rateLimit("eprof:" + anon, 10, 60_000)) return Response.json({ error: "Slow down." }, { status: 429 });
  const b = Body.safeParse(await req.json().catch(() => null));
  if (!b.success) return Response.json({ error: "Check the details." }, { status: 400 });
  if ("pick" in b.data) return Response.json({ profile: await savePickedRashi(anon, b.data.pick) });
  try {
    const chart = await chartFromBirth(b.data.birth);
    return Response.json({ profile: await saveChartProfile(anon, chart, "birth") });
  } catch {
    return Response.json({ error: "The stars are buffering. Try again." }, { status: 502 });
  }
}
