import { D, FactTable, featureCard, M, mono, P } from "@/lib/features/card";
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
    fmt, tag: "Squad report", id, path: "/squad", cta: "Check your squad. Find your Drama Starter.",
    body: (big) => (
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", fontFamily: D, fontWeight: 800, fontSize: big ? 120 : 80, lineHeight: 0.9 }}>{s.name}</div>
        <div style={mono(big ? 22 : 18, { color: P.signalInk, marginTop: 16 })}>{arch.name}</div>
        <div style={{ display: "flex", alignItems: "flex-end", marginTop: big ? 40 : 16 }}>
          <div style={{ display: "flex", fontFamily: M, fontWeight: 500, fontSize: big ? 260 : 150, lineHeight: 0.8, letterSpacing: -12 }}>{String(res.group_score_100)}</div>
          <div style={{ display: "flex", fontFamily: M, fontSize: big ? 64 : 46, color: P.ink3, marginLeft: 14 }}>/100</div>
        </div>
        <div style={mono(big ? 18 : 15, { color: P.ink3, marginTop: 16 })}>{`Group score · avg Guna Milan ${res.group_total_36}/36`}</div>
        <div style={{ display: "flex", marginTop: big ? 44 : 20 }}>
          <FactTable size={big ? 30 : 24} rows={members.map((m, i) => [m.nick.slice(0, 14), ROLE[res.roles[i]].label])} />
        </div>
      </div>
    ),
  });
}
