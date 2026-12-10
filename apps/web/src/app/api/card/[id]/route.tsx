import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import QRCode from "qrcode";
import { MODE_LABEL } from "@/lib/copy";
import { getCheck } from "@/lib/checks";
import { fullReport, getScan, hookView } from "@/lib/scan";
import { background } from "@/lib/server";

const SITE = process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "https://astroapocalypse.com");

// Design tokens (PRD 03 §1.1) inlined: ImageResponse can't read CSS custom properties.
const T = { canvas: "#18143D", c950: "#0E0B26", c700: "#2C266A", cream: "#FFF7EC", secondary: "#CFC8E8", muted: "#9A92C4", gold: "#FFD166", coral: "#FF5F6D" };

const svg = async (file: string) => "data:image/svg+xml;base64," + (await readFile(join(process.cwd(), "public", "mascot", file))).toString("base64");

const PENDING_VERDICT = "The stars have spoken. Full report inside.";
/** v2 checks use the v2 report's verdict (cached, generated once); legacy v1 scans keep the v1 copy. */
async function paidVerdict(scan: NonNullable<Awaited<ReturnType<typeof getScan>>>) {
  const check = await getCheck(scan.id);
  if (!check) return (await fullReport(scan)).verdict;
  const { getReport } = await import("@/lib/writer");
  const st = await getReport(check, check.unlocked_tier ?? "match", background, false);
  return st.status === "ready" && st.report.verdict ? st.report.verdict : PENDING_VERDICT;
}

// GET /api/card/:id?fmt=story|square  -> PNG share card (9:16 or 1:1). Unpaid: first digit + "?" only.
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const fmt = new URL(req.url).searchParams.get("fmt") === "square" ? "square" : "story";
  const scan = await getScan(id);
  if (!scan) return new Response("not found", { status: 404 });

  const hook = hookView(scan);
  const host = SITE.replace(/^https?:\/\//, "");
  const link = `${SITE}/c/${id}`;
  const qr = await QRCode.toDataURL(link, { margin: 1, width: 260, color: { dark: T.canvas, light: "#FFFFFF" } });
  const names = scan.hide_names ? ["Person A", "Person B"] : [scan.a_nick, scan.b_nick];
  const verdict = scan.paid ? await paidVerdict(scan) : "The other digit is locked. The drama isn't.";
  const score = scan.paid ? String(Math.round(scan.result.guna_milan.score_100)) : `${hook.scoreFirstDigit}?`;
  const [mark, mascot] = await Promise.all([svg("mark.svg"), svg(scan.paid ? "pose-08.svg" : "pose-04.svg")]);
  const W = 1080, H = fmt === "story" ? 1920 : 1080;
  const big = fmt === "story";

  return new ImageResponse(
    (
      <div style={{ width: W, height: H, display: "flex", flexDirection: "column", justifyContent: "space-between", padding: big ? 90 : 64,
        background: `radial-gradient(120% 70% at 50% 0%, ${T.c700} 0%, ${T.canvas} 55%, ${T.c950} 100%)`, color: T.cream, fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 34 }}>
          <div style={{ display: "flex", alignItems: "center", fontWeight: 800 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={mark} width={72} height={72} style={{ marginRight: 16 }} alt="" />
            <span>Astro</span><span style={{ color: T.gold }}>Apocalypse</span>
          </div>
          <div style={{ display: "flex", padding: "10px 24px", borderRadius: 999, border: `3px solid ${T.muted}`, color: T.secondary, fontSize: 28, fontWeight: 700, letterSpacing: 2 }}>
            {MODE_LABEL[scan.mode].toUpperCase()} CHECK
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={mascot} width={big ? 380 : 260} height={big ? 380 : 260} style={{ marginBottom: big ? 40 : 10 }} alt="" />
          <div style={{ display: "flex", fontSize: big ? 72 : 56, fontWeight: 800, textAlign: "center" }}>
            {names[0]}<span style={{ color: T.gold, margin: "0 18px" }}>×</span>{names[1]}
          </div>
          <div style={{ display: "flex", fontSize: 30, color: T.secondary, marginTop: 14 }}>
            {hook.a.sun} · {hook.a.rashi} moon   ×   {hook.b.sun} · {hook.b.rashi} moon
          </div>
          <div style={{ display: "flex", alignItems: "flex-end", marginTop: big ? 50 : 20 }}>
            <div style={{ display: "flex", fontSize: big ? 280 : 200, fontWeight: 800, lineHeight: 1, color: T.gold, letterSpacing: -8 }}>{score}</div>
            <div style={{ display: "flex", fontSize: 64, marginBottom: 28, color: T.secondary }}>/100</div>
          </div>
          <div style={{ display: "flex", fontSize: big ? 44 : 34, textAlign: "center", marginTop: big ? 40 : 16, maxWidth: 900, lineHeight: 1.3, fontWeight: 700 }}>
            {verdict}
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 36, fontWeight: 800, color: T.gold }}>Check yours before you text back →</div>
            <div style={{ display: "flex", fontSize: 30, color: T.secondary, marginTop: 6 }}>{host}/c/{id}</div>
            <div style={{ display: "flex", fontSize: 22, color: T.muted, marginTop: 8 }}>For entertainment only</div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qr} width={big ? 200 : 160} height={big ? 200 : 160} style={{ borderRadius: 16 }} alt="" />
        </div>
      </div>
    ),
    { width: W, height: H, headers: { "cache-control": scan.paid && verdict !== PENDING_VERDICT ? "public, max-age=86400" : "public, max-age=60" } },
  );
}
