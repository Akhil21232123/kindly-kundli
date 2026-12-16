import { z } from "zod";
import { getServerUser } from "@/lib/auth-server";
import { getCosmicId } from "@/lib/cosmic";
import { ID_RE, ipOf } from "@/lib/features/input";
import { createQuestion } from "@/lib/ask/server";
import { checkQuestion, TOPIC_KEYS } from "@/lib/ask/topics";
import type { TopicKey } from "@/lib/ask/types";
import { anonId, rateLimit, track } from "@/lib/server";

// POST /api/ask {cosmic_id, topic, question} → {id}. Computes the topic for the next 12 months (engine /v2/ask) and
// stores the question privately. Nothing of the answer is returned: /ask/<id> shows the free teaser and the pay step.
const Body = z.object({ cosmic_id: z.string().regex(ID_RE), topic: z.enum(TOPIC_KEYS as [TopicKey, ...TopicKey[]]), question: z.string().max(400) });

export async function POST(req: Request) {
  if (!rateLimit("ask:" + ipOf(req), 12, 60_000)) return Response.json({ error: "Too many at once. Try again in a minute." }, { status: 429 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Pick a topic and write your question." }, { status: 400 });
  const chk = checkQuestion(parsed.data.question);
  if (!chk.ok) return Response.json({ error: chk.reason, reframe: chk.reframe, help: chk.help ?? null }, { status: 422 });
  const [anon, user] = await Promise.all([anonId(true), getServerUser().catch(() => null)]);
  const c = await getCosmicId(parsed.data.cosmic_id);
  if (!c) return Response.json({ error: "not found" }, { status: 404 });
  if (anon !== c.anon_id) return Response.json({ error: "You can only ask about a sky you made." }, { status: 403 });
  try {
    const row = await createQuestion(c, parsed.data.topic, chk.text, anon!, user?.id ?? null);
    await track("ask_created", { anon, scanId: row.id, props: { topic: row.topic } });
    return Response.json({ id: row.id });
  } catch (e) {
    if (e instanceof Error && e.message === "inputs purged") return Response.json({ error: "Birth details on this sky were auto-deleted after 30 days. Make a fresh one." }, { status: 410 });
    console.error("ask", e);
    return Response.json({ error: "The planets are slow right now. Try again." }, { status: 502 });
  }
}
