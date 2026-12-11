import { featureCard } from "@/lib/features/card";
import { P } from "@/lib/palette";
import { getRoast, roastPack } from "@/lib/features/roast";
import { INTENSITY_LABEL } from "@/lib/features/roastCopy";

// GET /api/roast/:id/card?fmt=story|square -> PNG (paid roast packs only)
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const fmt = new URL(req.url).searchParams.get("fmt") === "square" ? "square" : "story";
  const r = await getRoast(id);
  if (!r) return new Response("not found", { status: 404 });
  if (!r.paid) return new Response("unlock the roast pack first", { status: 402 });
  const pack = await roastPack(r);
  const c = r.chart;
  return featureCard({
    fmt, tag: `Rashi Roast · ${INTENSITY_LABEL[r.intensity].split(" ")[0]}`, path: `/roast?from=${id}`, cta: "Roast me back →",
    body: (big) => (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
        <div style={{ display: "flex", fontSize: big ? 44 : 34, color: P.secondary }}>{r.nick} is officially</div>
        <div style={{ display: "flex", fontSize: big ? 88 : 64, fontWeight: 900, color: P.pink, textAlign: "center", lineHeight: 1.05, marginTop: 16, maxWidth: 940 }}>{pack.title}</div>
        <div style={{ display: "flex", fontSize: 30, color: P.secondary, marginTop: 20 }}>
          {c.sun_sign_western} sun · {c.moon.rashi} moon · {c.moon.nakshatra}
        </div>
        <div style={{ display: "flex", flexDirection: "column", marginTop: big ? 60 : 28, maxWidth: 920 }}>
          {pack.lines.slice(0, big ? 3 : 1).map((l, i) => (
            <div key={i} style={{ display: "flex", fontSize: big ? 40 : 36, lineHeight: 1.3, marginTop: i ? 30 : 0, textAlign: "center", justifyContent: "center" }}>{`"${l.text}"`}</div>
          ))}
        </div>
      </div>
    ),
  });
}
