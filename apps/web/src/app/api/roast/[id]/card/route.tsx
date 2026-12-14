import { D, FactTable, featureCard, mono, P } from "@/lib/features/card";
import { getRoast, roastPack } from "@/lib/features/roast";
import { INTENSITY_LABEL } from "@/lib/features/roastCopy";

const plain = (s: string) => s.replace(/^[^\p{L}\p{N}]+/u, "");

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
    fmt, tag: `Rashi Roast · ${INTENSITY_LABEL[r.intensity].split(" ")[0]} heat`, id, path: `/roast?from=${id}`, cta: "Roast me back. Your kundli, your turn.",
    body: (big) => (
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={mono(big ? 22 : 18, { color: P.ink3 })}>{`${r.nick} is officially`}</div>
        <div style={{ display: "flex", fontFamily: D, fontWeight: 800, fontSize: big ? 112 : 76, lineHeight: 0.92, color: P.signalInk, marginTop: 14 }}>{pack.title}</div>
        <div style={{ display: "flex", marginTop: big ? 44 : 24 }}>
          <FactTable size={big ? 30 : 24} rows={[["Sun", c.sun_sign_western], ["Moon", c.moon.rashi], ["Nakshatra", c.moon.nakshatra]]} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", marginTop: big ? 44 : 22 }}>
          {pack.lines.slice(0, big ? 3 : 1).map((l, i) => (
            <div key={i} style={{ display: "flex", marginTop: i ? 28 : 0 }}>
              <div style={mono(big ? 20 : 17, { color: P.signalInk, width: big ? 90 : 76, paddingTop: 8 })}>{`F-0${i + 1}`}</div>
              <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
                <div style={mono(big ? 17 : 15, { color: P.ink3 })}>{plain(l.label)}</div>
                <div style={{ display: "flex", fontSize: big ? 38 : 30, lineHeight: 1.25, marginTop: 6 }}>{l.text}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    ),
  });
}
