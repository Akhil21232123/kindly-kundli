import { SITE_URL } from "@/lib/site/url";
import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { FilmHeader, FilmFooter } from "@/components/film/FilmHeader";
import { DepthFx } from "@/components/depth/DepthFx";
import { NavProgress } from "@/components/ux/NavProgress";
import { Toaster } from "@/components/ds/Toast";
import { PageView } from "@/components/PageView";
import InstallPrompt from "@/components/ux/InstallPrompt";
import { InviteNote } from "@/components/share/InviteNote";
import { Suspense } from "react";
import { tierPrice } from "@/lib/pricing";
import { P } from "@/lib/palette";

// v4.1 type (owner pick, 14 Dec: "A · Clean modern"): Geist for everything, Geist Mono for small data,
// Tiro Devanagari for the gold Devanagari accents (nakshatra, rashi). Latin Geist includes ₹.
// One Geist family for headings and body (they were two families over the same files: double preloads).
const body = localFont({
  src: [{ path: "../fonts/geist-400.woff2", weight: "400" }, { path: "../fonts/geist-500.woff2", weight: "500" }, { path: "../fonts/geist-600.woff2", weight: "600" }, { path: "../fonts/geist-700.woff2", weight: "700" }],
  variable: "--nf-body", display: "swap", adjustFontFallback: "Arial",
});
const mono = localFont({
  src: [{ path: "../fonts/geistmono-400.woff2", weight: "400" }, { path: "../fonts/geistmono-500.woff2", weight: "500" }],
  variable: "--nf-mono", display: "swap", preload: false, adjustFontFallback: false,
});
const deva = localFont({
  src: [{ path: "../fonts/tiro-deva.woff2", weight: "400" }],
  variable: "--nf-deva", display: "swap", preload: false, adjustFontFallback: false,
});


export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "AstroApocalypse · your sky, rewound", template: "%s · AstroApocalypse" },
  description: `Your real birth-night sky, your 2027 by Gochar and Dasha, and a kundli match that roasts you both. Indian astrology, done properly. Free to start; full match ${tierPrice("match")}.`,
  openGraph: { title: "AstroApocalypse", description: "Your sky, rewound to the night you were born.", type: "website", siteName: "AstroApocalypse", locale: "en_IN" },
  twitter: { card: "summary_large_image" },
  appleWebApp: { capable: true, title: "AstroApocalypse", statusBarStyle: "black-translucent" },
};
export const viewport: Viewport = { themeColor: P.canvas, width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${body.variable} ${mono.variable} ${deva.variable} h-full`}>
      <body className="min-h-full flex flex-col relative">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[80] focus:bg-lime-400 focus:px-4 focus:py-3 focus:text-on-cta focus:font-bold">Skip to content</a>
        <Suspense fallback={null}><FilmHeader /></Suspense>
        <div id="main" className="flex flex-1 flex-col min-h-svh">{children}</div>
        <FilmFooter />
        <DepthFx />
        <NavProgress />
        <Toaster />
        <Suspense fallback={null}><PageView /></Suspense>
        <Suspense fallback={null}><InstallPrompt /></Suspense>
        <InviteNote />
      </body>
    </html>
  );
}
