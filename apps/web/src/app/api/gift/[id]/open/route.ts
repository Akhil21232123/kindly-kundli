import { getGift, holdGift } from "@/lib/gift";
import { anonId, track } from "@/lib/server";

const MSG = { unpaid: "This gift isn't ready yet. Ask the sender to finish paying.", own: "This is your own gift link. Send it to the person it's for.", used: "This gift was already opened." } as const;

// POST /api/gift/<id>/open → the friend accepts: their next year ahead on this device opens in full.
export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const g = await getGift(id);
  if (!g) return Response.json({ error: "Gift not found." }, { status: 404 });
  const anon = await anonId(true);
  const r = await holdGift(g, anon);
  if (r !== "ok") return Response.json({ error: MSG[r] }, { status: 409 });
  await track("gift_opened", { anon, scanId: id });
  return Response.json({ next: "/forecast/new" });
}
