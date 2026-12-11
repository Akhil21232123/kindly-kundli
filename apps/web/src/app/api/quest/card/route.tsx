import { ImageResponse } from "next/og";
import QRCode from "qrcode";
import { BG, cardImages, P, SITE, SITE_SHORT } from "@/components/engagement/cardAssets";
import { getRun } from "@/lib/engagement/questServer";
import { titleFor } from "@/lib/engagement/quest";
import { prettyDay } from "@/lib/engagement/time";

// GET /api/quest/card?run=ID -> 9:16 PNG with score, title and a "beat my score" QR.
export async function GET(req: Request) {
  const run = await getRun(new URL(req.url).searchParams.get("run") ?? "");
  if (!run) return new Response("not found", { status: 404 });
  const { logo, mascot } = await cardImages();
  const qr = await QRCode.toDataURL(`${SITE}/quest?vs=${run.id}`, { margin: 1, width: 260, color: { dark: P.canvas, light: P.bone } });
  const W = 1080, H = 1920;
  const who = run.nickname ?? "A mystery kaleshi";

  return new ImageResponse(
    (
      <div style={{ width: W, height: H, display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 90, background: BG, color: P.bone, fontFamily: "sans-serif", border: `12px solid ${P.lime}` }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 34 }}>
          <div style={{ display: "flex", alignItems: "center", fontWeight: 800, letterSpacing: 1 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logo} width={84} height={84} style={{ marginRight: 18 }} alt="" />
            ASTROAPOCALYPSE
          </div>
          <div style={{ display: "flex", padding: "10px 24px", borderRadius: 999, border: `3px solid ${P.bone}` }}>{run.practice ? "Practice run" : "Kalesh Quest"}</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={mascot} width={340} height={340} style={{ marginBottom: 50 }} alt="" />
          <div style={{ display: "flex", fontSize: 44, color: P.secondary }}>{who} survived {prettyDay(run.day)} with</div>
          <div style={{ display: "flex", alignItems: "flex-end", marginTop: 20 }}>
            <div style={{ display: "flex", fontSize: 260, fontWeight: 900, lineHeight: 1, color: P.lime }}>{run.score}</div>
            <div style={{ display: "flex", fontSize: 56, marginBottom: 30, color: P.secondary }}>/1000</div>
          </div>
          <div style={{ display: "flex", fontSize: 76, fontWeight: 900, marginTop: 40, textAlign: "center" }}>{run.title}</div>
          <div style={{ display: "flex", fontSize: 40, color: P.secondary, marginTop: 20, maxWidth: 880, textAlign: "center" }}>{titleFor(run.score).blurb}</div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 40, fontWeight: 800, color: P.lime }}>Beat my score →</div>
            <div style={{ display: "flex", fontSize: 30, color: P.secondary }}>{SITE_SHORT}/quest</div>
            <div style={{ display: "flex", fontSize: 22, color: P.muted, marginTop: 8 }}>For entertainment only</div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qr} width={220} height={220} style={{ borderRadius: 16 }} alt="" />
        </div>
      </div>
    ),
    { width: W, height: H, headers: { "cache-control": "public, max-age=86400" } },
  );
}
