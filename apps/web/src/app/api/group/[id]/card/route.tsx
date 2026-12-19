import { ImageResponse } from "next/og";
import { publicName } from "@/lib/features/input";
import QRCode from "qrcode";
import { getGroup, groupView } from "@/lib/group";
import { ogFonts, skySvg } from "@/lib/og/sky";
import { CODE_RE } from "@/lib/referral";
import { SITE_URL } from "@/lib/site/url";

// GET /api/group/<id>/card[?ref=code] → 1080x1920 story card: group name, nicknames and roles. No birth data, no scores.
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const g = await getGroup(id);
  if (!g) return new Response("not found", { status: 404 });
  const v = await groupView(g, null);
  const ref = new URL(req.url).searchParams.get("ref");
  const link = `${SITE_URL}/group/${id}${ref && CODE_RE.test(ref) ? `?ref=${ref}` : ""}`;
  const W = 1080, H = 1920;
  const bg = await skySvg({ lat: 23, lst: 60, w: W, h: H, fov: 120, bodies: [] });
  const qr = await QRCode.toDataURL(link, { margin: 1, width: 260, color: { dark: "#04050A", light: "#EDE9E1" } });
  return new ImageResponse(
    (
      <div style={{ width: W, height: H, display: "flex", position: "relative", background: "#04050A", color: "#EDE9E1", fontFamily: "Geist" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={bg} width={W} height={H} style={{ position: "absolute", inset: 0 }} alt="" />
        <div style={{ position: "absolute", inset: 0, display: "flex", background: "linear-gradient(180deg, rgba(4,5,10,.3), rgba(4,5,10,.9) 45%, rgba(4,5,10,.98))" }} />
        <div style={{ position: "relative", display: "flex", flexDirection: "column", justifyContent: "space-between", width: W, height: H, padding: 96 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 34, fontWeight: 700 }}>
            <div style={{ display: "flex" }}>Astro<span style={{ color: "#D8B56A" }}>Apocalypse</span></div>
            <div style={{ display: "flex", fontWeight: 400, fontSize: 28, color: "#9D998F" }}>Group chart</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 34, color: "#D8B56A" }}>Our group, by the stars</div>
            <div style={{ display: "flex", fontSize: 96, fontWeight: 700, letterSpacing: -3, lineHeight: 1.05, marginTop: 10 }}>{g.name}</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: 56 }}>
              {v.members.slice(0, 8).map((m) => (
                <div key={m.i} style={{ display: "flex", justifyContent: "space-between", padding: "18px 26px", borderRadius: 18, background: "rgba(22,24,33,.85)", border: "1px solid rgba(237,233,225,.14)" }}>
                  <span style={{ fontSize: 40, fontWeight: 700 }}>{publicName(m.nick)}</span><span style={{ fontSize: 32, color: "#D8B56A" }}>{m.role.name.replace(/^The /, "")}</span>
                </div>
              ))}
            </div>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", fontSize: 38, fontWeight: 700, color: "#D8B56A" }}>Add your sky to the group →</div>
              <div style={{ display: "flex", fontSize: 30, color: "#C9C5BC", marginTop: 8 }}>{SITE_URL.replace(/^https?:\/\//, "")}</div>
              <div style={{ display: "flex", fontSize: 22, color: "#7B786F", marginTop: 10 }}>Drik Ganita maths, Lahiri ayanamsa.</div>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr} width={190} height={190} style={{ borderRadius: 18 }} alt="" />
          </div>
        </div>
      </div>
    ),
    { width: W, height: H, fonts: await ogFonts(), headers: { "cache-control": "public, max-age=600" } },
  );
}
