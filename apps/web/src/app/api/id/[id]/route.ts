import { connection } from "next/server";
import { getCosmicId, idView } from "@/lib/cosmic";
import { anonId } from "@/lib/server";
import { ID_RE } from "@/lib/features/input";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  if (!ID_RE.test(id)) return Response.json({ error: "not found" }, { status: 404 });
  const row = await getCosmicId(id);
  if (!row) return Response.json({ error: "not found" }, { status: 404 });
  return Response.json(await idView(row, await anonId(false)));
}
