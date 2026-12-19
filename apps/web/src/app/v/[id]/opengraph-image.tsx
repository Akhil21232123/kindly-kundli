import { ImageResponse } from "next/og";
import { publicName } from "@/lib/features/input";
import { getCosmicId } from "@/lib/cosmic";
import { ID_RE } from "@/lib/features/input";
import { ogFonts, skySvg } from "@/lib/og/sky";
import { publicSky } from "@/lib/sky-privacy";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "An invite to match birth skies on AstroApocalypse";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const row = ID_RE.test(id) ? await getCosmicId(id) : null;
  const sky = row?.chart.sky ? publicSky(row.chart.sky) : null; // public image: Moon only, coarse (QA v4 B1)
  const bg = sky ? await skySvg({ lat: sky.lat, lst: sky.lst, w: 1200, h: 630, bodies: Object.entries(sky.bodies).map(([k, [ra, dec]]) => ({ ra, dec, tone: "brass" as const, big: k === "Moon" })) }) : null;
  const nick = publicName(row?.nick) || "Someone";
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#04050A", color: "#EDE9E1" }}>
      {bg && <img src={bg} width={1200} height={630} style={{ position: "absolute", inset: 0 }} alt="" />}
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 380, display: "flex", background: "linear-gradient(180deg, rgba(4,5,10,0), rgba(4,5,10,.94) 45%)" }} />
      <div style={{ position: "absolute", left: 64, right: 64, bottom: 56, display: "flex", flexDirection: "column", gap: 10, fontFamily: "Geist" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 24, color: "#D8B56A" }}><span>Kundli milan</span><span style={{ color: "#9D998F" }}>· an invite</span></div>
        <div style={{ display: "flex", fontWeight: 700, fontSize: 74, lineHeight: 1.04, letterSpacing: -2 }}>{`${nick} wants to match skies with you.`}</div>
        <div style={{ display: "flex", fontSize: 26, color: "#C9C5BC", marginTop: 8 }}>36-point Guna Milan from both your real birth skies · free to start</div>
      </div>
    </div>,
    { ...size, fonts: await ogFonts() },
  );
}
