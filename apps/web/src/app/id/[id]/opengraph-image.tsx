import { ImageResponse } from "next/og";
import { publicName } from "@/lib/features/input";
import { getCosmicId } from "@/lib/cosmic";
import { ID_RE } from "@/lib/features/input";
import { ogFonts, skySvg } from "@/lib/og/sky";
import { publicSky } from "@/lib/sky-privacy";
import { NAK_TITLE, YONI_HI } from "@/lib/copy/id-lines";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "A Rashi Patra on AstroApocalypse: someone's real birth-night sky";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const row = ID_RE.test(id) ? await getCosmicId(id) : null;
  const m = row?.chart.moon as (NonNullable<typeof row>["chart"]["moon"] & { yoni?: string; gana?: string }) | undefined;
  const sky = row?.chart.sky ? publicSky(row.chart.sky) : null; // public image: Moon only, coarse (QA v4 B1)
  const bg = sky ? await skySvg({ lat: sky.lat, lst: sky.lst, w: 1200, h: 630, bodies: Object.entries(sky.bodies).map(([k, [ra, dec]]) => ({ ra, dec, tone: "bone" as const, big: k === "Moon" })) }) : null;
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#04050A", color: "#EDE9E1" }}>
      {bg && <img src={bg} width={1200} height={630} style={{ position: "absolute", inset: 0 }} alt="" />}
      <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 760, display: "flex", background: "linear-gradient(90deg, rgba(4,5,10,.92) 55%, rgba(4,5,10,0))" }} />
      <div style={{ position: "relative", display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 64px", width: 760, gap: 8, fontFamily: "Geist" }}>
        <div style={{ display: "flex", fontSize: 24, fontWeight: 700, color: "#EDE9E1" }}>Astro<span style={{ color: "#D8B56A" }}>Apocalypse</span></div>
        <div style={{ display: "flex", fontSize: 24, color: "#D8B56A", marginTop: 26 }}>Rashi patra · birth-night sky</div>
        <div style={{ display: "flex", fontWeight: 700, fontSize: 96, lineHeight: 1.02, letterSpacing: -3 }}>{publicName(row?.nick) || "Your sky"}</div>
        <div style={{ display: "flex", fontSize: 36, color: "#C9C5BC" }}>{m ? `born under ${m.nakshatra}` : "rewound to the night you were born"}</div>
        {m && NAK_TITLE[m.nakshatra_index] && <div style={{ display: "flex", fontSize: 24, color: "#9D998F" }}>{NAK_TITLE[m.nakshatra_index]}</div>}
        {m && <div style={{ display: "flex", gap: 40, marginTop: 24, fontWeight: 700, fontSize: 32 }}>
          <div style={{ display: "flex", flexDirection: "column" }}><span style={{ fontWeight: 400, fontSize: 18, color: "#7B786F" }}>Chandra rashi</span>{m.rashi}</div>
          {m.yoni && <div style={{ display: "flex", flexDirection: "column" }}><span style={{ fontWeight: 400, fontSize: 18, color: "#7B786F" }}>Animal</span>{YONI_HI[m.yoni] ?? m.yoni}</div>}
          {m.gana && <div style={{ display: "flex", flexDirection: "column" }}><span style={{ fontWeight: 400, fontSize: 18, color: "#7B786F" }}>Gana</span>{m.gana}</div>}
        </div>}
        <div style={{ display: "flex", fontSize: 24, color: "#D8B56A", marginTop: 28 }}>Rewind your own sky, free →</div>
      </div>
    </div>,
    { ...size, fonts: await ogFonts() },
  );
}
