import "server-only";
import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import QRCode from "qrcode";
import type { ReactNode } from "react";
import { P } from "@/lib/palette";

export const SITE = process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "https://astroapocalypse.com");

/** Same look as /api/card/[id]: flat midnight canvas with a lime frame, mascot mark header, QR + short URL footer, entertainment line. */
export async function featureCard(o: { fmt: "story" | "square"; tag: string; path: string; cta: string; body: (big: boolean) => ReactNode }) {
  const big = o.fmt === "story";
  const W = 1080, H = big ? 1920 : 1080;
  const logo = "data:image/svg+xml;base64," + (await readFile(join(process.cwd(), "public", "mascot", "mark.svg"))).toString("base64");
  const qr = await QRCode.toDataURL(`${SITE}${o.path}`, { margin: 1, width: 260, color: { dark: P.canvas, light: P.bone } });
  const short = `${SITE.replace(/^https?:\/\//, "")}${o.path.split("?")[0]}`;
  return new ImageResponse(
    (
      <div style={{ width: W, height: H, display: "flex", flexDirection: "column", justifyContent: "space-between", padding: big ? 90 : 64,
        background: P.canvas, color: P.bone, fontFamily: "sans-serif", border: `12px solid ${P.lime}` }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 34, opacity: 0.9 }}>
          <div style={{ display: "flex", alignItems: "center", fontWeight: 800, letterSpacing: 1 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logo} width={84} height={84} style={{ marginRight: 18 }} alt="" />
            ASTROAPOCALYPSE
          </div>
          <div style={{ display: "flex", padding: "10px 24px", borderRadius: 999, border: `3px solid ${P.bone}` }}>{o.tag}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>{o.body(big)}</div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 34, fontWeight: 800, color: P.lime }}>{o.cta}</div>
            <div style={{ display: "flex", fontSize: 32, color: P.secondary }}>{short}</div>
            <div style={{ display: "flex", fontSize: 22, color: P.muted, marginTop: 8 }}>For entertainment only</div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qr} width={big ? 220 : 170} height={big ? 220 : 170} style={{ borderRadius: 16 }} alt="" />
        </div>
      </div>
    ),
    { width: W, height: H, headers: { "cache-control": "public, max-age=3600" } },
  );
}
