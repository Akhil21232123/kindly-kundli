import { ImageResponse } from "next/og";
import { ogFonts, skySvg } from "@/lib/og/sky";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "AstroApocalypse: the Big Decisions report";

/** Product share card: generic text only. Also used by the private /decide/<id> pages, so it never shows anyone's question or report. */
export default async function Image() {
  const bg = await skySvg({ lat: 23, lst: 200, w: 1200, h: 630, fov: 120, bodies: [] });
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#04050A", color: "#EDE9E1", fontFamily: "Geist" }}>
      <img src={bg} width={1200} height={630} style={{ position: "absolute", inset: 0 }} alt="" />
      <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 860, display: "flex", background: "linear-gradient(90deg, rgba(4,5,10,.95) 60%, rgba(4,5,10,0))" }} />
      <div style={{ position: "relative", display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 72px", width: 860, gap: 16 }}>
        <div style={{ display: "flex", fontSize: 28, color: "#D8B56A" }}>The Big Decisions report</div>
        <div style={{ display: "flex", fontWeight: 700, fontSize: 74, lineHeight: 1.04, letterSpacing: -2 }}>Big decisions, read from your chart.</div>
        <div style={{ display: "flex", fontSize: 30, color: "#C9C5BC", lineHeight: 1.3 }}>Job or business, studies, marriage timing, money habits, where to live. Next 24 months, in plain English.</div>
        <div style={{ display: "flex", fontSize: 26, color: "#9D998F", marginTop: 14 }}>Astro<span style={{ color: "#D8B56A" }}>Apocalypse</span></div>
      </div>
    </div>,
    { ...size, fonts: await ogFonts() },
  );
}
