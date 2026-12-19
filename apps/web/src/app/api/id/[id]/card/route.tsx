import { ImageResponse } from "next/og";
import { publicName } from "@/lib/features/input";
import QRCode from "qrcode";
import { getCosmicId } from "@/lib/cosmic";
import { ID_RE } from "@/lib/features/input";
import { ogFonts, skySvg } from "@/lib/og/sky";
import { publicSky } from "@/lib/sky-privacy";
import { NAK_TITLE, YONI_HI } from "@/lib/copy/id-lines";
import { SITE_URL } from "@/lib/site/url";

const CODE = /^(?:ca)?[a-z2-9]{6}$/; // lib/referral.ts CODE_RE (friend code, or a campus code with the "ca" prefix)

// GET /api/id/<id>/card[?ref=code] → 1080x1920 Rashi Patra story card. Public data only (same as the link preview):
// nickname, Chandra rashi, nakshatra, yoni, gana and a coarse Moon-only sky. Never birth date, time, city or degrees.
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const row = ID_RE.test(id) ? await getCosmicId(id) : null;
  if (!row) return new Response("not found", { status: 404 });
  const ref = new URL(req.url).searchParams.get("ref");
  const link = `${SITE_URL}/id/${id}${ref && CODE.test(ref) ? `?ref=${ref}` : ""}`;
  const m = row.chart.moon as typeof row.chart.moon & { yoni?: string; gana?: string };
  const W = 1080, H = 1920;
  const sky = row.chart.sky ? publicSky(row.chart.sky) : null;
  const bg = await skySvg({ lat: sky?.lat ?? 23, lst: sky?.lst ?? 60, w: W, h: H, fov: 120,
    bodies: sky ? Object.entries(sky.bodies).map(([k, [ra, dec]]) => ({ ra, dec, tone: "bone" as const, big: k === "Moon" })) : [] });
  const qr = await QRCode.toDataURL(link, { margin: 1, width: 260, color: { dark: "#04050A", light: "#EDE9E1" } });
  const fact = (k: string, v: string) => (
    <div style={{ display: "flex", flexDirection: "column", padding: "22px 28px", borderRadius: 18, background: "rgba(22,24,33,.85)", border: "1px solid rgba(237,233,225,.14)" }}>
      <span style={{ fontSize: 26, color: "#7B786F" }}>{k}</span><span style={{ fontSize: 44, fontWeight: 700 }}>{v}</span>
    </div>
  );
  return new ImageResponse(
    (
      <div style={{ width: W, height: H, display: "flex", position: "relative", background: "#04050A", color: "#EDE9E1", fontFamily: "Geist" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={bg} width={W} height={H} style={{ position: "absolute", inset: 0 }} alt="" />
        <div style={{ position: "absolute", inset: 0, display: "flex", background: "linear-gradient(180deg, rgba(4,5,10,.2), rgba(4,5,10,.82) 50%, rgba(4,5,10,.97))" }} />
        <div style={{ position: "relative", display: "flex", flexDirection: "column", justifyContent: "space-between", width: W, height: H, padding: 96 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 34, fontWeight: 700 }}>
            <div style={{ display: "flex" }}>Astro<span style={{ color: "#D8B56A" }}>Apocalypse</span></div>
            <div style={{ display: "flex", fontWeight: 400, fontSize: 28, color: "#9D998F" }}>Rashi Patra</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 34, color: "#D8B56A" }}>The sky the night I was born</div>
            <div style={{ display: "flex", fontSize: 120, fontWeight: 700, letterSpacing: -4, lineHeight: 1.02, marginTop: 10 }}>{publicName(row.nick)}</div>
            <div style={{ display: "flex", fontSize: 52, color: "#C9C5BC", marginTop: 16 }}>{`born under ${m.nakshatra}`}</div>
            {NAK_TITLE[m.nakshatra_index] && <div style={{ display: "flex", fontSize: 36, color: "#9D998F", marginTop: 10 }}>{NAK_TITLE[m.nakshatra_index]}</div>}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 18, marginTop: 64 }}>
              {fact("Chandra rashi", m.rashi)}
              {m.yoni ? fact("Yoni", YONI_HI[m.yoni] ?? m.yoni) : null}
              {m.gana ? fact("Gana", m.gana) : null}
            </div>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", fontSize: 38, fontWeight: 700, color: "#D8B56A" }}>Rewind your own sky →</div>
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
