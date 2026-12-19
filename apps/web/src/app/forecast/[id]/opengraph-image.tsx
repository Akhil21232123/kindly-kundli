import { ImageResponse } from "next/og";
import { publicName } from "@/lib/features/input";
import { ogFonts } from "@/lib/og/sky";
import { yearShare } from "@/lib/year/share";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Someone's year ahead on AstroApocalypse: life areas from Gochar and Dasha";

// Link preview of a shared 2027: the free view only (year word, life-area strengths). No birth data.
export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const y = await yearShare(id);
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", background: "#04050A", color: "#EDE9E1", fontFamily: "Geist", padding: 64, gap: 48 }}>
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", width: 520 }}>
        <div style={{ display: "flex", fontSize: 24, fontWeight: 700 }}>Astro<span style={{ color: "#D8B56A" }}>Apocalypse</span></div>
        <div style={{ display: "flex", fontSize: 28, color: "#D8B56A", marginTop: 30 }}>{y ? `${publicName(y.nick)}'s` : "Your"}</div>
        <div style={{ display: "flex", fontSize: 150, fontWeight: 700, letterSpacing: -6, lineHeight: 1 }}>Year ahead</div>
        <div style={{ display: "flex", fontSize: 30, color: "#C9C5BC", marginTop: 10 }}>{y ? `A ${y.word.toLowerCase()} year · best month ${y.best}` : "Your year from Gochar and Dasha"}</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", gap: 10, flex: 1 }}>
        {(y?.areas ?? []).slice(0, 5).map((a) => (
          <div key={a.title} style={{ display: "flex", justifyContent: "space-between", padding: "14px 22px", borderRadius: 14, background: "rgba(22,24,33,.9)", border: "1px solid rgba(237,233,225,.14)", fontSize: 28 }}>
            <span style={{ fontWeight: 700 }}>{a.title}</span><span style={{ color: a.word === "Strong" ? "#D8B56A" : "#C9C5BC" }}>{a.word}</span>
          </div>
        ))}
      </div>
    </div>,
    { ...size, fonts: await ogFonts() },
  );
}
