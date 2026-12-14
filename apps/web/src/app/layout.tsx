import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { SiteHeader } from "@/components/ds/SiteHeader";
import { SiteFooter } from "@/components/ds/SiteFooter";
import { Toaster } from "@/components/ds/Toast";
import { PageView } from "@/components/PageView";
import { Suspense } from "react";
import { tierPrice } from "@/lib/pricing";
import { P } from "@/lib/palette";

// Design v3 ("instrument"): Archivo (variable wght + wdth, condensed for display), IBM Plex Sans (body),
// IBM Plex Mono (every number, coordinate and label). ₹ comes from a one-glyph Plex subset (--nf-rupee).
const display = localFont({ src: "../fonts/archivo.woff2", variable: "--nf-display", weight: "100 900", display: "swap", adjustFontFallback: "Arial" });
const body = localFont({
  src: [{ path: "../fonts/plexsans-400.woff2", weight: "400" }, { path: "../fonts/plexsans-500.woff2", weight: "500" }, { path: "../fonts/plexsans-600.woff2", weight: "600" }],
  variable: "--nf-body", display: "swap", adjustFontFallback: "Arial",
});
const mono = localFont({
  src: [{ path: "../fonts/plexmono-400.woff2", weight: "400" }, { path: "../fonts/plexmono-500.woff2", weight: "500" }],
  variable: "--nf-mono", display: "swap", adjustFontFallback: false,
});
const rupee = localFont({ src: "../fonts/rupee.woff2", variable: "--nf-rupee", weight: "100 900", display: "block", adjustFontFallback: false });

const SITE = process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "https://astroapocalypse.com");

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: "AstroApocalypse: check your situationship's kundli",
  description: `Real Vedic chart maths, unreal roasts. Check compatibility with your partner, crush, ex or bestie. Free hook, ${tierPrice("match")} full report.`,
  openGraph: { title: "AstroApocalypse", description: "Kindly check your kundli before you text back.", type: "website" },
  appleWebApp: { capable: true, title: "AstroApocalypse", statusBarStyle: "black-translucent" },
};
export const viewport: Viewport = { themeColor: P.canvas, width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${display.variable} ${body.variable} ${mono.variable} ${rupee.variable} h-full`}>
      <body className="min-h-full flex flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[80] focus:rounded-full focus:bg-lime-400 focus:px-4 focus:py-3 focus:text-on-cta focus:font-bold">Skip to content</a>
        <SiteHeader />
        <div id="main" className="flex flex-1 flex-col">{children}</div>
        <SiteFooter />
        <Toaster />
        <Suspense fallback={null}><PageView /></Suspense>
      </body>
    </html>
  );
}
