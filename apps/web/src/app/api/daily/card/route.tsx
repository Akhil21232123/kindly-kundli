import { ImageResponse } from "next/og";
import { ogFonts, skySvg } from "@/lib/og/sky";
import { SITE_URL } from "@/lib/site/url";
import { RASHIS } from "@/lib/engagement/archetype";
import { forecast } from "@/lib/engagement/forecast";
import { getDay, getTransits } from "@/lib/engagement/server";
import { addDays, isDay, prettyDay, todayIST } from "@/lib/engagement/time";

// GET /api/daily/card?rashi=Mesha&date=YYYY-MM-DD -> 9:16 PNG. No personal data: only rashi + date.
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const moon = RASHIS.indexOf(sp.get("rashi") ?? "");
  const day = sp.get("date") ?? todayIST();
  const today = todayIST();
  if (moon < 0 || !isDay(day) || day < addDays(today, -60) || day > addDays(today, 2)) return new Response("bad request", { status: 400 });
  const [t, d] = await Promise.all([getTransits(day), getDay(day, null, null, null).catch(() => null)]);
  const f = forecast(moon, day, t);
  const W = 1080, H = 1920;
  const hot = f.kalesh >= 75, warm = f.kalesh >= 50;
  const tone = hot ? "#D9532F" : warm ? "#D8B56A" : "#A9C79B";
  const bg = await skySvg({ lat: 23, lst: moon * 30 + 15, w: W, h: H, fov: 120, bodies: [] });
  const chip = { display: "flex", padding: "14px 26px", borderRadius: 18, background: "rgba(22,24,33,.85)", border: "1px solid rgba(237,233,225,.14)", fontSize: 30 } as const;

  return new ImageResponse(
    (
      <div style={{ width: W, height: H, display: "flex", position: "relative", background: "#04050A", color: "#EDE9E1", fontFamily: "Geist" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={bg} width={W} height={H} style={{ position: "absolute", inset: 0 }} alt="" />
        <div style={{ position: "absolute", inset: 0, display: "flex", background: "linear-gradient(180deg, rgba(4,5,10,.3), rgba(4,5,10,.9) 55%, rgba(4,5,10,.97))" }} />
        <div style={{ position: "relative", display: "flex", flexDirection: "column", justifyContent: "space-between", width: W, height: H, padding: 96 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 34, fontWeight: 700 }}>
            <div style={{ display: "flex" }}>Astro<span style={{ color: "#D8B56A" }}>Apocalypse</span></div>
            <div style={{ display: "flex", fontWeight: 400, fontSize: 30, color: "#9D998F" }}>{prettyDay(day)}</div>
          </div>

          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 34, color: "#D8B56A" }}>Daily Kalesh forecast</div>
            <div style={{ display: "flex", fontSize: 110, fontWeight: 700, letterSpacing: -4, lineHeight: 1.02, marginTop: 10 }}>{`${f.rashi} Chandra`}</div>

            <div style={{ display: "flex", alignItems: "flex-end", marginTop: 60 }}>
              <div style={{ display: "flex", fontSize: 240, fontWeight: 700, lineHeight: 0.9, letterSpacing: -10, color: tone }}>{f.kalesh}</div>
              <div style={{ display: "flex", flexDirection: "column", marginLeft: 18, marginBottom: 14 }}>
                <span style={{ fontSize: 60, color: tone }}>%</span>
                <span style={{ fontSize: 34, color: "#C9C5BC" }}>{f.meter.label}</span>
              </div>
            </div>
            <div style={{ display: "flex", height: 16, borderRadius: 8, background: "rgba(237,233,225,.12)", marginTop: 34 }}>
              <div style={{ display: "flex", width: `${f.kalesh}%`, height: 16, borderRadius: 8, background: tone }} />
            </div>

            <div style={{ display: "flex", fontSize: 48, fontWeight: 700, marginTop: 64, lineHeight: 1.25 }}>{f.oneLiner}</div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 18, marginTop: 56 }}>
              <div style={chip}>{`Go easy on: ${f.avoid.rashi} Chandra`}</div>
              <div style={chip}>{`Team up with: ${f.vibe.rashi} Chandra`}</div>
              {d && <div style={chip}>{`Colour: ${d.vara.colour} (${d.vara.name})`}</div>}
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", fontSize: 36, fontWeight: 700, color: "#D8B56A" }}>Get yours →</div>
              <div style={{ display: "flex", fontSize: 30, color: "#C9C5BC", marginTop: 6 }}>{`${SITE_URL.replace(/^https?:\/\//, "")}/daily`}</div>
            </div>
            <div style={{ display: "flex", fontSize: 24, color: "#7B786F" }}>Real Gochar. For entertainment only.</div>
          </div>
        </div>
      </div>
    ),
    { width: W, height: H, fonts: await ogFonts(), headers: { "cache-control": "public, max-age=3600" } },
  );
}
