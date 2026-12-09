import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import QRCode from "qrcode";
import { MODE_LABEL } from "@/lib/copy";
import { fullReport, getScan, hookView } from "@/lib/scan";

const SITE = process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "https://astroapocalypse.com");

// GET /api/card/:id?fmt=story|square  -> PNG share card (9:16 or 1:1)
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const fmt = new URL(req.url).searchParams.get("fmt") === "square" ? "square" : "story";
  const scan = await getScan(id);
  if (!scan) return new Response("not found", { status: 404 });

  const hook = hookView(scan);
  const short = `${SITE.replace(/^https?:\/\//, "")}/s/${id}`;
  const qr = await QRCode.toDataURL(`${SITE}/s/${id}?ref=${id}`, { margin: 1, width: 260, color: { dark: "#18143d", light: "#ffffff" } });
  const names = scan.hide_names ? ["Person A", "Person B"] : [scan.a_nick, scan.b_nick];
  const verdict = scan.paid ? (await fullReport(scan)).verdict : hook.teaser[0];
  const score = scan.paid ? String(scan.result.guna_milan.score_100) : `${hook.scoreFirstDigit}?`;

  const logo = "data:image/png;base64," + (await readFile(join(process.cwd(), "public", "icon-192.png"))).toString("base64");
  const mascot = "data:image/png;base64," + (await readFile(join(process.cwd(), "public", "icon-512.png"))).toString("base64");
  const W = 1080, H = fmt === "story" ? 1920 : 1080;
  const big = fmt === "story";

  return new ImageResponse(
    (
      <div style={{ width: W, height: H, display: "flex", flexDirection: "column", justifyContent: "space-between", padding: big ? 90 : 64,
        background: "linear-gradient(160deg, #18143d 0%, #2b2266 55%, #e8743b 135%)", color: "white", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 34, opacity: 0.9 }}>
          <div style={{ display: "flex", alignItems: "center", fontWeight: 800, letterSpacing: 1 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logo} width={84} height={84} style={{ borderRadius: 42, marginRight: 18 }} alt="" />
            ASTROAPOCALYPSE
          </div>
          <div style={{ display: "flex", padding: "10px 24px", borderRadius: 999, border: "3px solid rgba(255,255,255,0.6)" }}>{MODE_LABEL[scan.mode]} check</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          {big && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={mascot} width={360} height={360} style={{ borderRadius: 72, marginBottom: 60 }} alt="" />
          )}
          <div style={{ display: "flex", fontSize: big ? 64 : 52, fontWeight: 800, textAlign: "center" }}>{names[0]} × {names[1]}</div>
          <div style={{ display: "flex", fontSize: 30, opacity: 0.8, marginTop: 14 }}>
            {hook.a.sun} · {hook.a.rashi} moon   ×   {hook.b.sun} · {hook.b.rashi} moon
          </div>
          <div style={{ display: "flex", alignItems: "flex-end", marginTop: big ? 70 : 30 }}>
            <div style={{ display: "flex", fontSize: big ? 300 : 220, fontWeight: 900, lineHeight: 1, color: "#ffd166" }}>{score}</div>
            <div style={{ display: "flex", fontSize: 60, marginBottom: 30, opacity: 0.85 }}>/100</div>
          </div>
          <div style={{ display: "flex", fontSize: big ? 44 : 36, textAlign: "center", marginTop: big ? 50 : 20, maxWidth: 900, lineHeight: 1.3 }}>
            {`"${verdict}"`}
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 34, fontWeight: 700 }}>Check yours →</div>
            <div style={{ display: "flex", fontSize: 32, opacity: 0.85 }}>{short}</div>
            <div style={{ display: "flex", fontSize: 22, opacity: 0.6, marginTop: 8 }}>For entertainment only</div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qr} width={big ? 220 : 170} height={big ? 220 : 170} style={{ borderRadius: 16 }} alt="" />
        </div>
      </div>
    ),
    { width: W, height: H, headers: { "cache-control": scan.paid ? "public, max-age=86400" : "public, max-age=60" } },
  );
}
