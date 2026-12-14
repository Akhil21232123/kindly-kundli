import { D, FactTable, featureCard, M, mono, P } from "@/lib/features/card";
import { RASHIS } from "@/lib/engagement/archetype";
import { forecast } from "@/lib/engagement/forecast";
import { getTransits } from "@/lib/engagement/server";
import { addDays, isDay, prettyDay, todayIST } from "@/lib/engagement/time";

// GET /api/daily/card?rashi=Mesha&date=YYYY-MM-DD -> 9:16 PNG. No personal data: only rashi + date.
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const moon = RASHIS.indexOf(sp.get("rashi") ?? "");
  const day = sp.get("date") ?? todayIST();
  const today = todayIST();
  if (moon < 0 || !isDay(day) || day < addDays(today, -60) || day > addDays(today, 2)) return new Response("bad request", { status: 400 });
  const f = forecast(moon, day, await getTransits(day));
  const segs = 20, on = Math.round(f.kalesh / 5);
  return featureCard({
    fmt: "story", tag: `Daily Kalesh · ${prettyDay(day)}`, path: `/daily?rashi=${f.rashi}`, cta: "Get your forecast. Free, every morning.",
    body: () => (
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={mono(22, { color: P.ink3 })}>{`${f.sign} · sidereal · transits 06:00 IST`}</div>
        <div style={{ display: "flex", fontFamily: D, fontWeight: 800, fontSize: 150, lineHeight: 0.9, marginTop: 10 }}>
          <span>{f.rashi}</span><span style={{ color: P.signalInk, marginLeft: 26 }}>Moon</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginTop: 50 }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={mono(20, { color: P.ink3 })}>Kalesh meter</div>
            <div style={{ display: "flex", fontFamily: D, fontWeight: 800, fontSize: 56, marginTop: 6 }}>{f.meter.label}</div>
          </div>
          <div style={{ display: "flex", alignItems: "flex-end", fontFamily: M, fontWeight: 500 }}>
            <span style={{ fontSize: 170, lineHeight: 0.8, letterSpacing: -8 }}>{String(f.kalesh)}</span><span style={{ fontSize: 56, color: P.ink3, marginLeft: 8 }}>%</span>
          </div>
        </div>
        <div style={{ display: "flex", marginTop: 22 }}>
          {Array.from({ length: segs }, (_, i) => (
            <div key={i} style={{ display: "flex", flex: 1, height: 26, marginLeft: i ? 5 : 0, background: i < on ? (i >= 15 ? P.signal : P.ink) : P.paper3 }} />
          ))}
        </div>
        <div style={{ display: "flex", fontFamily: D, fontWeight: 800, fontSize: 52, lineHeight: 1.02, marginTop: 50 }}>{`“${f.oneLiner}”`}</div>
        <div style={{ display: "flex", marginTop: 46 }}>
          <FactTable size={30} rows={[["Lucky chai", f.chai], ["Avoid", `${f.avoid.rashi} moons`], ["Vibe with", f.vibe.rashi], ["Moon today", f.moonTransit.rashi]]} />
        </div>
      </div>
    ),
  });
}
