import { getServerUser } from "@/lib/auth-server";
import { deepTeaser, deepWords, readingById, words } from "@/lib/numerology";
import { anonId } from "@/lib/server";

// GET /api/numerology/[id] → the owner's reading (back from sign-in, or just paid); `deep` only once paid.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[A-Za-z0-9]{6,16}$/.test(id)) return Response.json({ error: "not found" }, { status: 404 });
  const [anon, user] = await Promise.all([anonId(false), getServerUser().catch(() => null)]);
  const r = await readingById(id, anon, user?.id ?? null);
  if (!r) return Response.json({ error: "not found" }, { status: 404 });
  if (!r.paid) return Response.json({ id: r.id, paid: false, words: words(r.result), teaser: deepTeaser(r.result.deep, null) }, { headers: { "cache-control": "no-store" } });
  if (!r.result.deep) return Response.json({ paid: true, error: "Type your name and date again to see the detail." }, { status: 409 });
  return Response.json({ id: r.id, paid: true, words: words(r.result), deep: deepWords(r.result.deep) }, { headers: { "cache-control": "no-store" } });
}
