import { ImageResponse } from "next/og";
import { publicName } from "@/lib/features/input";
import QRCode from "qrcode";
import { ogFonts, skySvg } from "@/lib/og/sky";
import { CODE_RE } from "@/lib/referral";
import { SITE_URL } from "@/lib/site/url";
import { yearShare } from "@/lib/year/share";

// GET /api/year/<id>/card[?ref=code] → 1080x1920 "My year ahead" story card from the free view: the year's word, best month
// and life-area strengths. Never birth data, degrees, dasha dates or paid month text.
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const y = await yearShare(id);
  if (!y) return new Response("not found", { status: 404 });
  const ref = new URL(req.url).searchParams.get("ref");
  const link = `${SITE_URL}/forecast/${id}${ref && CODE_RE.test(ref) ? `?ref=${ref}` : ""}`;
  const W = 1080, H = 1920;
  const bg = await skySvg({ lat: 23, lst: 120, w: W, h: H, fov: 120, bodies: [] });
  const qr = await QRCode.toDataURL(link, { margin: 1, width: 260, color: { dark: "#04050A", light: "#EDE9E1" } });
  const tone = (w: string) => (w === "Strong" ? "#D8B56A" : w === "Good" ? "#EDE9E1" : "#9D998F");
  return new ImageResponse(
    (
      <div style={{ width: W, height: H, display: "flex", position: "relative", background: "#04050A", color: "#EDE9E1", fontFamily: "Geist" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={bg} width={W} height={H} style={{ position: "absolute", inset: 0 }} alt="" />
        <div style={{ position: "absolute", inset: 0, display: "flex", background: "linear-gradient(180deg, rgba(4,5,10,.3), rgba(4,5,10,.9) 40%, rgba(4,5,10,.98))" }} />
        <div style={{ position: "relative", display: "flex", flexDirection: "column", justifyContent: "space-between", width: W, height: H, padding: 96 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 34, fontWeight: 700 }}>
            <div style={{ display: "flex" }}>Astro<span style={{ color: "#D8B56A" }}>Apocalypse</span></div>
            <div style={{ display: "flex", fontWeight: 400, fontSize: 28, color: "#9D998F" }}>Gochar + Dasha</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 34, color: "#D8B56A" }}>{`${publicName(y.nick)}'s`}</div>
            <div style={{ display: "flex", fontSize: 150, fontWeight: 700, letterSpacing: -6, lineHeight: 1 }}>Year ahead</div>
            <div style={{ display: "flex", fontSize: 50, color: "#C9C5BC", marginTop: 8 }}>{`A ${y.word.toLowerCase()} year · best month ${y.best}`}</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 52 }}>
              {y.areas.slice(0, 6).map((a) => (
                <div key={a.title} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "18px 26px", borderRadius: 18, background: "rgba(22,24,33,.85)", border: "1px solid rgba(237,233,225,.14)" }}>
                  <div style={{ display: "flex", flexDirection: "column" }}>
                    <span style={{ fontSize: 38, fontWeight: 700 }}>{a.title}</span>
                    {a.peaks.length > 0 && <span style={{ fontSize: 24, color: "#7B786F" }}>{`peaks: ${a.peaks.join(", ")}`}</span>}
                  </div>
                  <span style={{ fontSize: 36, fontWeight: 700, color: tone(a.word) }}>{a.word}</span>
                </div>
              ))}
            </div>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", fontSize: 38, fontWeight: 700, color: "#D8B56A" }}>See your own year ahead →</div>
              <div style={{ display: "flex", fontSize: 30, color: "#C9C5BC", marginTop: 8 }}>{SITE_URL.replace(/^https?:\/\//, "")}</div>
              <div style={{ display: "flex", fontSize: 22, color: "#7B786F", marginTop: 10 }}>Drik Ganita maths, Lahiri ayanamsa.</div>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr} width={190} height={190} style={{ borderRadius: 18 }} alt="" />
          </div>
        </div>
      </div>
    ),
    { width: W, height: H, fonts: await ogFonts(), headers: { "cache-control": "public, max-age=3600" } },
  );
}
