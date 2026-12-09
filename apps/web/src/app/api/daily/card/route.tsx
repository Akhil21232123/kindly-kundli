import { ImageResponse } from "next/og";
import { BG, cardImages, SITE_SHORT } from "@/components/engagement/cardAssets";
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
  const { logo, mascot } = await cardImages();
  const W = 1080, H = 1920;
  const pill = { display: "flex", padding: "12px 28px", borderRadius: 999, background: "rgba(255,255,255,0.12)", fontSize: 34 } as const;

  return new ImageResponse(
    (
      <div style={{ width: W, height: H, display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 90, background: BG, color: "white", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 34 }}>
          <div style={{ display: "flex", alignItems: "center", fontWeight: 800, letterSpacing: 1 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logo} width={84} height={84} style={{ borderRadius: 42, marginRight: 18 }} alt="" />
            ASTROAPOCALYPSE
          </div>
          <div style={{ display: "flex", opacity: 0.85 }}>{prettyDay(day)}</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={mascot} width={300} height={300} style={{ borderRadius: 60, marginBottom: 40 }} alt="" />
          <div style={{ display: "flex", fontSize: 40, color: "#ffd166", fontWeight: 800, letterSpacing: 4 }}>DAILY KALESH FORECAST</div>
          <div style={{ display: "flex", fontSize: 72, fontWeight: 900, marginTop: 16 }}>{f.rashi} Moon</div>
          <div style={{ display: "flex", fontSize: 32, opacity: 0.75 }}>({f.sign}, sidereal)</div>

          <div style={{ display: "flex", flexDirection: "column", width: 860, marginTop: 50 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 38, fontWeight: 800 }}>
              <div style={{ display: "flex" }}>Kalesh meter</div>
              <div style={{ display: "flex", color: "#ffd166" }}>{f.kalesh}% · {f.meter.label}</div>
            </div>
            <div style={{ display: "flex", height: 44, borderRadius: 22, background: "rgba(255,255,255,0.15)", marginTop: 16 }}>
              <div style={{ display: "flex", width: `${f.kalesh}%`, height: 44, borderRadius: 22, background: "linear-gradient(90deg,#ffd166,#ff5f6d)" }} />
            </div>
          </div>

          <div style={{ display: "flex", fontSize: 46, textAlign: "center", marginTop: 56, maxWidth: 900, lineHeight: 1.3 }}>{`"${f.oneLiner}"`}</div>

          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: 56, gap: 20 }}>
            <div style={pill}>Lucky chai: {f.chai}</div>
            <div style={{ display: "flex", gap: 20 }}>
              <div style={pill}>Avoid: {f.avoid.rashi} moons</div>
              <div style={pill}>Vibe with: {f.vibe.rashi}</div>
            </div>
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 36, fontWeight: 700 }}>Get your forecast →</div>
            <div style={{ display: "flex", fontSize: 32, opacity: 0.85 }}>{SITE_SHORT}/daily</div>
          </div>
          <div style={{ display: "flex", fontSize: 24, opacity: 0.6 }}>Real transits. For entertainment only.</div>
        </div>
      </div>
    ),
    { width: W, height: H, headers: { "cache-control": "public, max-age=3600" } },
  );
}
