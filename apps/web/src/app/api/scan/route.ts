import { z } from "zod";
import { astro } from "@/lib/astro";
import { q } from "@/lib/db";
import { recordAction } from "@/lib/engagement/progress";
import { anonId, rateLimit, shortId, track } from "@/lib/server";

const Person = z.object({
  nick: z.string().trim().min(1).max(24),
  birth_date: z.iso.date(),
  birth_time: z.string().regex(/^\d{2}:\d{2}$/).nullable(),
  place_id: z.number().int().positive(),
});
const Body = z.object({
  mode: z.enum(["partner", "crush", "ex", "friend", "cofounder", "roommate"]),
  a: Person,
  b: Person,
  hide_names: z.boolean().default(false),
  consent: z.literal(true),   // 18+ and permission to use the other person's details
  ref: z.string().max(16).nullish(),
});

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  if (!rateLimit("scan:" + ip, 20, 60_000)) return Response.json({ error: "Too many checks. Breathe. Try in a minute." }, { status: 429 });

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Check the details and try again." }, { status: 400 });
  const { mode, a, b, hide_names, ref } = parsed.data;

  const strip = (p: typeof a) => ({ birth_date: p.birth_date, birth_time: p.birth_time, place_id: p.place_id });
  let result;
  try {
    result = await astro.match(strip(a), strip(b));
  } catch (e) {
    console.error(e);
    return Response.json({ error: "The stars are buffering. Try again." }, { status: 502 });
  }

  const anon = await anonId(true);
  const id = shortId(8);
  await q(
    `insert into scans(id, anon_id, mode, a_nick, b_nick, hide_names, a_input, b_input, result, ref_scan_id)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [id, anon, mode, a.nick, b.nick, hide_names, strip(a), strip(b), result, ref ?? null],
  );
  await track("hook_viewed", { anon, scanId: id, props: { mode, ref: !!ref } });
  if (anon) await recordAction(anon, "scan_created", { scanId: id, mode }).catch((e) => console.error("xp", e));
  return Response.json({ id });
}
