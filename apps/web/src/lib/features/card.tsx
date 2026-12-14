import "server-only";
/**
 * Share-card kit for next/og (design v3 "Instrument"): paper + ink, 1px rules, the faint 12-column grid, the
 * line-drawn Saturn mark, condensed Archivo headlines and Plex Mono figures. Used by /api/card/[id] and the extras
 * cards (roast, squad, daily, quest, orbit).
 *
 * Fonts: Satori reads ttf/otf/woff only and has no variable axes, so scripts/brand/brand.py writes static TTFs to
 * src/fonts/og (Archivo instanced condensed at wdth 70 / wght 820, Plex Mono 400/500, Plex Sans 400/600, the ₹ glyph).
 * Plex Mono has no arrows or block glyphs: draw those as shapes.
 */
import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import QRCode from "qrcode";
import { Children, Fragment, isValidElement, type CSSProperties, type ReactElement, type ReactNode } from "react";
import { P } from "@/lib/palette";

export const SITE = process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "https://astroapocalypse.com");
export const SITE_SHORT = SITE.replace(/^https?:\/\//, "");
export { P };

export const D = "Archivo"; // condensed display
export const D7 = "ArchivoM"; // less condensed, for the wordmark
export const M = "PlexMono";
export const S = "PlexSans";

type Font = { name: string; data: ArrayBuffer; weight: 400 | 500 | 600 | 700 | 800; style: "normal" };
let fontCache: Promise<Font[]> | null = null;
export function ogFonts() {
  fontCache ??= (async () => {
    const f = async (file: string) => {
      const b = await readFile(join(process.cwd(), "src", "fonts", "og", file));
      return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
    };
    const [a8, a7, m4, m5, s4, s6, rp] = await Promise.all(
      ["archivo-cond-820.ttf", "archivo-cond-700.ttf", "plexmono-400.ttf", "plexmono-500.ttf", "plexsans-400.ttf", "plexsans-600.ttf", "rupee.ttf"].map(f));
    return [
      { name: D, data: a8, weight: 800, style: "normal" }, { name: D7, data: a7, weight: 700, style: "normal" },
      { name: M, data: m4, weight: 400, style: "normal" }, { name: M, data: m5, weight: 500, style: "normal" },
      { name: S, data: s4, weight: 400, style: "normal" }, { name: S, data: s6, weight: 600, style: "normal" },
      { name: "Rupee", data: rp, weight: 400, style: "normal" },
    ] satisfies Font[];
  })();
  return fontCache;
}

let markCache: Promise<string> | null = null;
export function markData() {
  markCache ??= readFile(join(process.cwd(), "public", "brand", "mark.svg")).then((b) => "data:image/svg+xml;base64," + b.toString("base64"));
  return markCache;
}
export const qrData = (url: string) => QRCode.toDataURL(url, { margin: 0, width: 300, errorCorrectionLevel: "M", color: { dark: P.ink, light: P.paper } });

const row: CSSProperties = { display: "flex" };
export const mono = (size: number, extra: CSSProperties = {}): CSSProperties => ({ display: "flex", fontFamily: `${M}, Rupee`, fontSize: size, letterSpacing: size * 0.08, textTransform: "uppercase", ...extra });

/** Faint vertical column rules (the page grid). */
export function Cols({ W, H, pad }: { W: number; H: number; pad: number }) {
  const n = 12, gap = 24, cw = (W - pad * 2 - gap * (n - 1)) / n;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, display: "flex" }}>
      {Array.from({ length: n }, (_, i) => (
        <div key={i} style={{ position: "absolute", top: 0, left: pad + i * (cw + gap), width: cw, height: H, borderLeft: `1px solid ${P.rule}`, borderRight: `1px solid ${P.rule}` }} />
      ))}
    </div>
  );
}

/** Thick ink rule with a mono label row under it. */
export function Strip({ left, right, size = 22, thick = 3 }: { left: ReactNode; right?: ReactNode; size?: number; thick?: number }) {
  return (
    <div style={{ ...row, width: "100%", justifyContent: "space-between", borderTop: `${thick}px solid ${P.ink}`, paddingTop: 14 }}>
      <div style={mono(size, { color: P.ink })}>{left}</div>
      {right != null && <div style={mono(size, { color: P.ink3 })}>{right}</div>}
    </div>
  );
}

/** Wordmark: the Saturn line glyph + ASTROAPOCALYPSE. */
export function Wordmark({ mark, size = 40 }: { mark: string; size?: number }) {
  return (
    <div style={{ ...row, alignItems: "center" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={mark} width={size * 1.5} height={size * 1.5} style={{ marginRight: size * 0.35 }} alt="" />
      <div style={{ display: "flex", fontFamily: D7, fontWeight: 700, fontSize: size, letterSpacing: size * 0.02 }}>ASTROAPOCALYPSE</div>
    </div>
  );
}

/** Ruled 3-column table of facts: label | a | b (or label | value). */
export function FactTable({ head, rows, size = 28 }: { head?: string[]; rows: string[][]; size?: number }) {
  const cols = (rows[0] ?? head ?? []).length;
  const w = cols === 3 ? ["28%", "36%", "36%"] : ["40%", "60%"];
  return (
    <div style={{ display: "flex", flexDirection: "column", width: "100%" }}>
      {head && (
        <div style={{ ...row, borderBottom: `2px solid ${P.ink}`, paddingBottom: 10 }}>
          {head.map((h, i) => <div key={i} style={mono(size * 0.68, { width: w[i], color: P.ink3 })}>{h}</div>)}
        </div>
      )}
      {rows.map((r, i) => (
        <div key={i} style={{ ...row, borderBottom: `1px solid ${P.rule}`, ...(!head && i === 0 ? { borderTop: `2px solid ${P.ink}` } : {}), padding: `${size * 0.42}px 0` }}>
          {r.map((c, j) => (
            <div key={j} style={j === 0 ? mono(size * 0.68, { width: w[j], color: P.ink3, alignItems: "center" }) : { display: "flex", width: w[j], fontFamily: `${M}, Rupee`, fontSize: size, color: P.ink }}>{c}</div>
          ))}
        </div>
      ))}
    </div>
  );
}

/** The sealed score: a solid ink redaction block of FIXED width (no digit count leaks), cut into slats. */
export function SealedBar({ h = 150, w = 430 }: { h?: number; w?: number }) {
  const slats = 6, gap = 3, sh = (h - gap * (slats - 1)) / slats;
  return (
    <div style={{ display: "flex", flexDirection: "column", width: w, height: h }}>
      {Array.from({ length: slats }, (_, i) => <div key={i} style={{ width: w, height: sh, marginTop: i ? gap : 0, background: P.ink }} />)}
    </div>
  );
}

/** Footer: QR to the link + the call to action + entertainment line, all ruled. */
export function Foot({ qr, path, cta, big }: { qr: string; path: string; cta: string; big: boolean }) {
  const q = big ? 220 : 150;
  return (
    <div style={{ ...row, alignItems: "flex-end", justifyContent: "space-between", borderTop: `2px solid ${P.ink}`, paddingTop: big ? 24 : 18 }}>
      <div style={{ display: "flex", flexDirection: "column", maxWidth: 680 }}>
        <div style={{ display: "flex", fontFamily: D, fontWeight: 800, fontSize: big ? 58 : 42, lineHeight: 0.95, color: P.ink }}>{cta}</div>
        <div style={mono(big ? 26 : 24, { color: P.ink, marginTop: 18, textTransform: "none", letterSpacing: 0.5 })}>{`${SITE_SHORT}${path}`}</div>
        <div style={mono(big ? 18 : 17, { color: P.ink3, marginTop: 14 })}>For entertainment only · Swiss Ephemeris · Lahiri</div>
      </div>
      <div style={{ display: "flex", padding: 10, border: `2px solid ${P.ink}`, background: P.paper }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={qr} width={q} height={q} alt="" />
      </div>
    </div>
  );
}

/** Satori lays a Fragment out as its own (row) box: hoist its children into the column instead. */
function flat(n: ReactNode): ReactNode {
  if (isValidElement(n) && n.type === Fragment) return Children.toArray((n as ReactElement<{ children: ReactNode }>).props.children);
  return n;
}

/** Frame: paper, grid, padding; children laid out top-to-bottom with space-between. */
export async function renderCard(o: { fmt: "story" | "square"; children: (k: { big: boolean; mark: string }) => ReactNode; cache?: string }) {
  const big = o.fmt === "story";
  const W = 1080, H = big ? 1920 : 1080, pad = big ? 84 : 64;
  const [fonts, mark] = await Promise.all([ogFonts(), markData()]);
  return new ImageResponse(
    (
      <div style={{ width: W, height: H, display: "flex", position: "relative", background: P.paper, color: P.ink, fontFamily: `${S}, Rupee` }}>
        <Cols W={W} H={H} pad={pad} />
        <div style={{ position: "absolute", left: pad, top: big ? 96 : 56, width: W - pad * 2, height: H - (big ? 96 + 84 : 56 + 52), display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          {flat(o.children({ big, mark }))}
        </div>
      </div>
    ),
    { width: W, height: H, fonts, headers: { "cache-control": o.cache ?? "public, max-age=3600" } },
  );
}

/** Extras cards (roast, squad): header strip, body, footer with QR. */
export async function featureCard(o: { fmt: "story" | "square"; tag: string; id?: string; path: string; cta: string; body: (big: boolean) => ReactNode }) {
  const qr = await qrData(`${SITE}${o.path}`);
  return renderCard({
    fmt: o.fmt,
    children: ({ big, mark }) => (
      <>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <Wordmark mark={mark} size={big ? 40 : 34} />
          <div style={{ display: "flex", marginTop: big ? 40 : 28 }}><Strip left={o.tag} right={o.id ? `NO. ${o.id}` : undefined} /></div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>{o.body(big)}</div>
        <Foot qr={qr} path={o.path.split("?")[0]} cta={o.cta} big={big} />
      </>
    ),
  });
}
