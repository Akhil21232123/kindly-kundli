import { z } from "zod";
import { getServerUser } from "@/lib/auth-server";
import { subjectOf } from "@/lib/engagement/day";
import { shownDailyChoice } from "@/lib/engagement/daily-choice";
import { dailyEntitlement, passRow, PRODUCT_OF } from "@/lib/engagement/daily-pass";
import { todayIST } from "@/lib/engagement/time";
import { anonId, rateLimit } from "@/lib/server";

const Body = z.object({ kind: z.enum(["day", "pass30"]) });

// POST { kind } → { id, product } for /api/checkout. Whose day comes from the server (choice cookie or first saved sky,
// never the client), the day is today in IST, the price comes from lib/products.ts at checkout.
export async function POST(req: Request) {
  const anon = (await anonId(true))!;
  if (!rateLimit("dpass:" + anon, 20, 60_000)) return Response.json({ error: "Too many tries. Give it a minute." }, { status: 429 });
  const b = Body.safeParse(await req.json().catch(() => null));
  if (!b.success) return Response.json({ error: "bad request" }, { status: 400 });
  const user = await getServerUser();
  const choice = await shownDailyChoice(anon, user?.id ?? null); // the day the page showed (explicit pick or first saved sky)
  if (!choice) return Response.json({ error: "Pick whose day it is first." }, { status: 400 });
  const subject = subjectOf(choice), day = todayIST();
  const have = await dailyEntitlement(anon, user?.id ?? null, subject, day);
  if (have && (b.data.kind === "day" || have.product === "daily_pass30")) return Response.json({ alreadyPaid: true });
  const id = await passRow(anon, user?.id ?? null, subject, b.data.kind, day);
  return Response.json({ id, product: PRODUCT_OF[b.data.kind] });
}
