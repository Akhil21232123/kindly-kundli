import { D, featureCard, M, mono, P } from "@/lib/features/card";
import { getRun } from "@/lib/engagement/questServer";
import { titleFor } from "@/lib/engagement/quest";
import { prettyDay } from "@/lib/engagement/time";

// GET /api/quest/card?run=ID -> 9:16 PNG with score, title and a "beat my score" QR.
export async function GET(req: Request) {
  const run = await getRun(new URL(req.url).searchParams.get("run") ?? "");
  if (!run) return new Response("not found", { status: 404 });
  const who = run.nickname ?? "A mystery kaleshi";
  return featureCard({
    fmt: "story", tag: run.practice ? "Kalesh Quest · practice" : "Kalesh Quest · ranked", id: run.id, path: `/quest?vs=${run.id}`, cta: "Beat my score. 60 seconds, today's sky.",
    body: () => (
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={mono(22, { color: P.ink3 })}>{`${who} survived ${prettyDay(run.day)} with`}</div>
        <div style={{ display: "flex", alignItems: "flex-end", marginTop: 26 }}>
          <div style={{ display: "flex", fontFamily: M, fontWeight: 500, fontSize: 280, lineHeight: 0.8, letterSpacing: -14 }}>{String(run.score)}</div>
          <div style={{ display: "flex", fontFamily: M, fontSize: 64, color: P.ink3, marginLeft: 14 }}>/1000</div>
        </div>
        <div style={{ display: "flex", marginTop: 26 }}>
          {Array.from({ length: 20 }, (_, i) => <div key={i} style={{ display: "flex", flex: 1, height: 22, marginLeft: i ? 5 : 0, background: i < Math.round(run.score / 50) ? P.ink : P.paper3 }} />)}
        </div>
        <div style={{ display: "flex", fontFamily: D, fontWeight: 800, fontSize: 104, lineHeight: 0.92, marginTop: 56, color: P.signalInk }}>{run.title}</div>
        <div style={{ display: "flex", fontSize: 40, lineHeight: 1.3, marginTop: 24, maxWidth: 900 }}>{titleFor(run.score).blurb}</div>
      </div>
    ),
  });
}
