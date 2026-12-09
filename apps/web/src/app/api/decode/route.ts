import { z } from "zod";
import { q } from "@/lib/db";
import { anonId, rateLimit, shortId, track } from "@/lib/server";
import { astroX } from "@/lib/features/astro";
import { ownScan } from "@/lib/features/decode";
import { CHIP_IDS, CHIPS } from "@/lib/features/decodeCopy";
import { ID_RE, ipOf, PersonBody, strip } from "@/lib/features/input";
import { detectCrisis } from "@/lib/features/safety";

const Body = z.object({
  scan: z.string().regex(ID_RE).nullish(),
  a: PersonBody.nullish(),
  b: PersonBody.nullish(),
  chips: z.array(z.enum(CHIP_IDS)).min(1).max(3),
  context: z.string().max(140).nullish(),
  consent: z.literal(true),
});

export async function POST(req: Request) {
  if (!rateLimit("decode:" + ipOf(req), 20, 60_000)) return Response.json({ error: "Too many decodes. Breathe. Try in a minute." }, { status: 429 });
  const raw = (await req.json().catch(() => null)) as { context?: unknown; chips?: unknown } | null;

  // SAFETY FIRST, before any validation or storage: abuse / violence / self-harm / monitoring -> stop.
  const chipText = Array.isArray(raw?.chips) ? raw.chips.map((c) => CHIPS.find((x) => x.id === c)?.label ?? "").join(" ") : "";
  const crisis = detectCrisis(typeof raw?.context === "string" ? raw.context : "", chipText);
  if (crisis) {
    await track("decode_safety_shown", { anon: await anonId(true), props: { kind: crisis } });
    return Response.json({ safety: crisis });
  }

  const parsed = Body.safeParse(raw);
  if (!parsed.success) return Response.json({ error: "Pick a situation and fill both people's details." }, { status: 400 });
  const d = parsed.data;

  let a, b, aNick, bNick, scanId: string | null = null;
  if (d.scan) {
    const s = await ownScan(d.scan);
    if (!s) return Response.json({ error: "We couldn't reuse that check. Enter both details instead." }, { status: 403 });
    [a, b, aNick, bNick, scanId] = [s.a_input, s.b_input, s.a_nick, s.b_nick, s.id];
  } else if (d.a && d.b) {
    [a, b, aNick, bNick] = [strip(d.a), strip(d.b), d.a.nick, d.b.nick];
  } else return Response.json({ error: "Fill both people's details." }, { status: 400 });

  let result;
  try {
    result = await astroX.kalesh(a, b);
  } catch (e) {
    console.error(e);
    return Response.json({ error: "The stars are buffering. Try again." }, { status: 502 });
  }
  const anon = await anonId(true);
  const id = shortId(8);
  // The context line is used only for the safety check above. It is never stored.
  await q(`insert into decodes(id, anon_id, scan_id, a_nick, b_nick, a_input, b_input, chips, result) values ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
    [id, anon, scanId, aNick, bNick, a, b, d.chips, result]);
  await track("decode_created", { anon, scanId: id, props: { chips: d.chips, reused_scan: !!scanId, level: result.level } });
  return Response.json({ id });
}
