import { connection } from "next/server";
import { getCosmicId } from "@/lib/cosmic";
import { anonId } from "@/lib/server";
import { ID_RE } from "@/lib/features/input";
import { getYear, yearView } from "@/lib/year/server";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  if (!ID_RE.test(id)) return Response.json({ error: "not found" }, { status: 404 });
  const row = await getYear(id);
  if (!row) return Response.json({ error: "not found" }, { status: 404 });
  const c = await getCosmicId(row.cosmic_id);
  return Response.json(yearView(row, c?.nick ?? "", await anonId(false)));
}
