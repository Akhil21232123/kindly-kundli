import { z } from "zod";
import { getServerUser } from "@/lib/auth-server";
import { cleanNick } from "@/lib/features/safety";
import { createGift } from "@/lib/gift";
import { anonId, rateLimit, track } from "@/lib/server";

const Body = z.object({ from: z.string().trim().max(24).optional() });

// POST /api/gift {from?} → { id }: a gift to pay for at /gift/<id> (product year_gift, priced server-side).
export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!rateLimit("gift:" + ip, 10, 60_000)) return Response.json({ error: "Too many tries. Give it a minute." }, { status: 429 });
  const p = Body.safeParse(await req.json().catch(() => ({})));
  if (!p.success) return Response.json({ error: "Keep the name to 24 characters." }, { status: 400 });
  const from = p.data.from || null;
  if (from && !cleanNick(from)) return Response.json({ error: "Pick a different name.", field: "from" }, { status: 400 });
  const [anon, user] = await Promise.all([anonId(true), getServerUser()]);
  const id = await createGift(anon!, user?.id ?? null, from);
  await track("gift_started", { anon, scanId: id });
  return Response.json({ id });
}
