import { connection } from "next/server";
import { getCosmicId, idView } from "@/lib/cosmic";
import { readingWithin } from "@/lib/writer/id";
import { anonId } from "@/lib/server";
import { ID_RE } from "@/lib/features/input";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  if (!ID_RE.test(id)) return Response.json({ error: "not found" }, { status: 404 });
  const row = await getCosmicId(id);
  if (!row) return Response.json({ error: "not found" }, { status: 404 });
  // ?wait=1 (the landing film calls it during the rewind): give the AI reading up to 7 s to land
  const wait = new URL(_req.url).searchParams.get("wait") === "1";
  const reading = await readingWithin(row, wait ? 7000 : 0);
  const fresh = reading ? null : await getCosmicId(id); // picks up a failure note written by the writer
  if (reading) row.copy = { ...(row.copy ?? { couplet: ["", ""] }), reading, ai: true };
  return Response.json(await idView(fresh ?? row, await anonId(false)));
}
