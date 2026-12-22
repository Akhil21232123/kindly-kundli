import { z } from "zod";
import { getServerUser } from "@/lib/auth-server";
import { ipOf } from "@/lib/features/input";
import { deepTeaser, deepWords, DOMAINS, getReading, words } from "@/lib/numerology";
import { anonId, rateLimit, track } from "@/lib/server";

const DATE = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((s) => {
  const d = new Date(s + "T00:00:00Z");
  return !Number.isNaN(+d) && d.getUTCFullYear() >= 1900 && d <= new Date();
}, "bad date");
const NAME = z.string().trim().min(2).max(60).regex(/[A-Za-z]/, "Use English letters for the name.");
const Body = z.object({
  domain: z.enum(DOMAINS as [string, ...string[]]),
  full_name: NAME,
  birth_date: DATE,
  partner_name: NAME.optional().or(z.literal("")),
  partner_date: DATE.optional().or(z.literal("")),
  business_name: z.string().trim().max(60).optional(),
});

/** Whole years from a YYYY-MM-DD birth date (for the free hook only; never stored). */
function ageOf(iso: string) {
  const [y, m, d] = iso.split("-").map(Number), t = new Date();
  return t.getUTCFullYear() - y - (t.getUTCMonth() + 1 < m || (t.getUTCMonth() + 1 === m && t.getUTCDate() < d) ? 1 : 0);
}

// POST /api/numerology → { id, words, paid, teaser | deep }: the detail only once bought (Numerology in detail). Cached per device + domain + inputs (lib/numerology.ts).
export async function POST(req: Request) {
  if (!rateLimit("num:" + ipOf(req), 20, 60_000)) return Response.json({ error: "Too many at once. Try again in a minute." }, { status: 429 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const f = parsed.error.issues[0]?.path[0];
    const msg = f === "full_name" || f === "partner_name" ? "Add the full name in English letters." : f?.toString().includes("date") ? "Check the birth date." : "Something was missing. Try again.";
    return Response.json({ error: msg, field: f }, { status: 400 });
  }
  const anon = (await anonId(true))!;
  const user = await getServerUser().catch(() => null);
  const d = parsed.data;
  try {
    const r = await getReading({ domain: d.domain as "life", full_name: d.full_name, birth_date: d.birth_date,
      partner_name: d.domain === "love" ? d.partner_name || null : null, partner_date: d.domain === "love" ? d.partner_date || null : null,
      business_name: d.domain === "business" ? d.business_name || null : null }, anon, user?.id ?? null);
    await track("numerology_created", { anon, scanId: r.id, props: { domain: d.domain } });
    return Response.json({ id: r.id, words: words(r.result), paid: r.paid,
      ...(r.paid && r.result.deep ? { deep: deepWords(r.result.deep) } : { teaser: deepTeaser(r.result.deep, ageOf(d.birth_date)) }) });
  } catch (e) {
    console.error(e);
    return Response.json({ error: "The numbers are slow right now. Try again." }, { status: 502 });
  }
}
