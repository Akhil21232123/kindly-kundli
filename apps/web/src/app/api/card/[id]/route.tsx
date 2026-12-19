import { ImageResponse } from "next/og";
import { publicName } from "@/lib/features/input";
import QRCode from "qrcode";
import { MODE_LABEL } from "@/lib/copy";
import { getCheck } from "@/lib/checks";
import { fullReport, getScan, hookView } from "@/lib/scan";
import { background } from "@/lib/server";
import { ogFonts, skySvg } from "@/lib/og/sky";
import { indianText } from "@/lib/indian";
import { SITE_URL } from "@/lib/site/url";




const PENDING_VERDICT = "The stars have spoken. Full report inside.";
/** v2 checks use the v2 report's verdict (cached, generated once); legacy v1 scans keep the v1 copy. */
async function paidVerdict(scan: NonNullable<Awaited<ReturnType<typeof getScan>>>) {
  const check = await getCheck(scan.id);
  if (!check) return (await fullReport(scan)).verdict;
  const { getReport } = await import("@/lib/writer");
  const st = await getReport(check, check.unlocked_tier ?? "match", background, false);
  return st.status === "ready" && st.report.verdict ? indianText(st.report.verdict, true, [check.a_nick, check.b_nick]) : PENDING_VERDICT;
}

// GET /api/card/:id?fmt=story|square  -> PNG share card (9:16 or 1:1). Unpaid: the score is sealed ("?"), no digit.
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const sp = new URL(req.url).searchParams;
  const fmt = sp.get("fmt") === "square" ? "square" : "story";
  const ref = sp.get("ref"); // the sharer's invite code (lib/referral.ts), carried by the QR
  const scan = await getScan(id);
  if (!scan) return new Response("not found", { status: 404 });

  const hook = hookView(scan);
  const host = SITE_URL.replace(/^https?:\/\//, "");
  // the QR opens a fresh match (not this one), with the sharer's invite when given
  const link = `${SITE_URL}/check${ref && /^[a-z2-9]{6}$/.test(ref) ? `?ref=${ref}` : ""}`;
  const qr = await QRCode.toDataURL(link, { margin: 1, width: 260, color: { dark: "#04050A", light: "#EDE9E1" } });
  const names = scan.hide_names ? ["Person A", "Person B"] : [publicName(scan.a_nick), publicName(scan.b_nick)];
  const verdict = scan.paid ? await paidVerdict(scan) : "Score sealed. The drama isn't.";
  const score = scan.paid ? String(scan.result.guna_milan.total) : "?"; // sealed: no digit before payment
  const W = 1080, H = fmt === "story" ? 1920 : 1080;
  const big = fmt === "story";
  const bg = await skySvg({ lat: 23, lst: 60 + (id.charCodeAt(0) % 12) * 30, w: W, h: H, fov: 120, bodies: [] });

  return new ImageResponse(
    (
      <div style={{ width: W, height: H, display: "flex", position: "relative", background: "#04050A", color: "#EDE9E1", fontFamily: "Geist" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={bg} width={W} height={H} style={{ position: "absolute", inset: 0 }} alt="" />
        <div style={{ position: "absolute", inset: 0, display: "flex", background: "linear-gradient(180deg, rgba(4,5,10,.35), rgba(4,5,10,.85) 60%, rgba(4,5,10,.97))" }} />
        <div style={{ position: "relative", display: "flex", flexDirection: "column", justifyContent: "space-between", width: W, height: H, padding: big ? 96 : 72 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 34, fontWeight: 700 }}>
            <div style={{ display: "flex" }}>Astro<span style={{ color: "#D8B56A" }}>Apocalypse</span></div>
            <div style={{ display: "flex", fontWeight: 400, fontSize: 28, color: "#9D998F" }}>{`${MODE_LABEL[scan.mode]} · kundli milan`}</div>
          </div>

          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", flexDirection: "column", fontSize: big ? 96 : 72, fontWeight: 700, lineHeight: 1.02, letterSpacing: -3 }}>
              <span>{names[0]}</span><span style={{ color: "#D8B56A" }}>{`& ${names[1]}`}</span>
            </div>
            <div style={{ display: "flex", fontSize: 30, color: "#C9C5BC", marginTop: 18 }}>
              {`${hook.a.nakshatra} · ${hook.a.rashi} Chandra   ×   ${hook.b.nakshatra} · ${hook.b.rashi} Chandra`}
            </div>
            <div style={{ display: "flex", alignItems: "flex-end", marginTop: big ? 70 : 34 }}>
              <div style={{ display: "flex", fontSize: big ? 260 : 190, fontWeight: 700, lineHeight: 0.9, color: "#D8B56A", letterSpacing: -10 }}>{score}</div>
              <div style={{ display: "flex", fontSize: 56, marginBottom: 18, marginLeft: 12, color: "#9D998F" }}>/36 guna</div>
            </div>
            <div style={{ display: "flex", fontSize: big ? 44 : 34, marginTop: big ? 44 : 22, maxWidth: 900, lineHeight: 1.3, fontWeight: 700 }}>{verdict}</div>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", fontSize: 36, fontWeight: 700, color: "#D8B56A" }}>Match your own skies →</div>
              <div style={{ display: "flex", fontSize: 28, color: "#C9C5BC", marginTop: 8 }}>{`${host}/check`}</div>
              <div style={{ display: "flex", fontSize: 22, color: "#7B786F", marginTop: 10 }}>Real Drik Ganita maths.</div>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr} width={big ? 190 : 150} height={big ? 190 : 150} style={{ borderRadius: 18 }} alt="" />
          </div>
        </div>
      </div>
    ),
    { width: W, height: H, fonts: await ogFonts(), headers: { "cache-control": scan.paid && verdict !== PENDING_VERDICT ? "public, max-age=86400" : "public, max-age=60" } },
  );
}
