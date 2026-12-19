import { ImageResponse } from "next/og";
import { ogFonts, skySvg } from "@/lib/og/sky";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "AstroApocalypse: the real sky, rewound to the night you were born";

/** Site-wide share card: a real star field over India, the wordmark and the one-line promise. */
export default async function Image() {
  const bg = await skySvg({ lat: 23, lst: 90, w: 1200, h: 630, fov: 120, bodies: [] });
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#04050A", color: "#EDE9E1", fontFamily: "Geist" }}>
      <img src={bg} width={1200} height={630} style={{ position: "absolute", inset: 0 }} alt="" />
      <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 820, display: "flex", background: "linear-gradient(90deg, rgba(4,5,10,.94) 55%, rgba(4,5,10,0))" }} />
      <div style={{ position: "relative", display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 72px", width: 820, gap: 14 }}>
        <div style={{ display: "flex", fontSize: 26, color: "#D8B56A" }}>Indian astrology, done properly</div>
        <div style={{ display: "flex", fontWeight: 700, fontSize: 84, lineHeight: 1.02, letterSpacing: -3 }}>Astro<span style={{ color: "#D8B56A" }}>Apocalypse</span></div>
        <div style={{ display: "flex", fontSize: 36, color: "#C9C5BC", lineHeight: 1.25 }}>The real sky, rewound to the night you were born.</div>
        <div style={{ display: "flex", fontSize: 24, color: "#9D998F", marginTop: 18 }}>Your nakshatra · Your year ahead · Kundli milan</div>
      </div>
    </div>,
    { ...size, fonts: await ogFonts() },
  );
}
