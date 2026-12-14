import { ImageResponse } from "next/og";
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
      <div style={{ position: "relative", display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 64px", width: 760, gap: 10 }}>
        <div style={{ display: "flex", fontFamily: "PlexMono", fontSize: 18, letterSpacing: 5, color: "#C9C5BC" }}>RASHI PATRA · ASTROAPOCALYPSE</div>
        <div style={{ display: "flex", fontFamily: "Bodoni", fontWeight: 500, fontSize: 112, lineHeight: 1, letterSpacing: -2 }}>{row?.nick ?? "Your sky"}</div>
        <div style={{ display: "flex", fontFamily: "Bodoni", fontWeight: 400, fontStyle: "italic", fontSize: 40, color: "#C9C5BC" }}>{m ? `born under ${m.nakshatra}` : "rewound to the night you were born"}</div>
        {m && <div style={{ display: "flex", fontFamily: "PlexMono", fontSize: 20, letterSpacing: 3, color: "#9D998F", marginTop: 6 }}>{(NAK_TITLE[m.nakshatra_index] ?? "").toUpperCase()}</div>}
        {m && <div style={{ display: "flex", gap: 34, marginTop: 26, fontFamily: "Bodoni", fontWeight: 500, fontSize: 34 }}>
          <div style={{ display: "flex", flexDirection: "column" }}><span style={{ fontFamily: "PlexMono", fontSize: 15, letterSpacing: 3, color: "#7B786F" }}>CHANDRA</span>{m.rashi}</div>
          {m.yoni && <div style={{ display: "flex", flexDirection: "column" }}><span style={{ fontFamily: "PlexMono", fontSize: 15, letterSpacing: 3, color: "#7B786F" }}>YONI</span>{YONI_HI[m.yoni] ?? m.yoni}</div>}
          {m.gana && <div style={{ display: "flex", flexDirection: "column" }}><span style={{ fontFamily: "PlexMono", fontSize: 15, letterSpacing: 3, color: "#7B786F" }}>GANA</span>{m.gana}</div>}
        </div>}
        <div style={{ display: "flex", fontFamily: "PlexSans", fontSize: 24, color: "#EDE9E1", marginTop: 30 }}>Rewind your own sky · free</div>
      </div>
    </div>,
    { ...size, fonts: await ogFonts() },
  );
}
