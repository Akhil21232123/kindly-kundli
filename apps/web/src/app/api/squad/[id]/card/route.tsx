import { featureCard } from "@/lib/features/card";
import { P } from "@/lib/palette";
import { ARCHETYPE, getMembers, getSquad, paidResult, ROLE } from "@/lib/features/squad";

// GET /api/squad/:id/card?fmt=story|square -> PNG (paid squads only)
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const fmt = new URL(req.url).searchParams.get("fmt") === "square" ? "square" : "story";
  const s = await getSquad(id);
  if (!s) return new Response("not found", { status: 404 });
  if (!s.paid) return new Response("unlock the squad report first", { status: 402 });
  const res = await paidResult(s);
  if (!res) return new Response("not ready", { status: 409 });
  const members = (await getMembers(id)).slice(0, res.n);
  const arch = ARCHETYPE[res.dominant_element];
  return featureCard({
    fmt, tag: "Squad report", path: "/squad", cta: "Check your squad →",
    body: (big) => (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
        <div style={{ display: "flex", fontSize: big ? 56 : 44, fontWeight: 800, textAlign: "center" }}>{s.name}</div>
        <div style={{ display: "flex", fontSize: big ? 40 : 32, color: P.pink, fontWeight: 800, marginTop: 12 }}>{arch.name}</div>
        <div style={{ display: "flex", alignItems: "flex-end", marginTop: big ? 40 : 16 }}>
          <div style={{ display: "flex", fontSize: big ? 240 : 170, fontWeight: 900, lineHeight: 1, color: P.lime }}>{String(res.group_score_100)}</div>
          <div style={{ display: "flex", fontSize: 60, marginBottom: 24, color: P.secondary }}>/100</div>
        </div>
        <div style={{ display: "flex", flexDirection: big ? "column" : "row", flexWrap: "wrap", justifyContent: "center", marginTop: big ? 50 : 20, maxWidth: 940 }}>
          {members.map((m, i) => (
            <div key={i} style={{ display: "flex", fontSize: big ? 38 : 28, margin: big ? "10px 0" : "6px 14px", justifyContent: "center" }}>
              {`${m.nick} · ${ROLE[res.roles[i]].label}`}
            </div>
          ))}
        </div>
      </div>
    ),
  });
}
