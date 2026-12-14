import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { FilmHeader, FilmFooter } from "@/components/film/FilmHeader";
import { Toaster } from "@/components/ds/Toast";
import { PageView } from "@/components/PageView";
import { Suspense } from "react";
import { tierPrice } from "@/lib/pricing";
import { P } from "@/lib/palette";

// v4 "Cinematic cosmic" (docs/design-v4.md): Bodoni Moda (display, optical size axis) for titles and names,
// IBM Plex Sans for UI, IBM Plex Mono for data captions and numbers. Latin subsets; ₹ falls back to the system face.
const display = localFont({
  src: [{ path: "../fonts/bodoni.woff2", style: "normal", weight: "400 900" }, { path: "../fonts/bodoni-italic.woff2", style: "italic", weight: "400 900" }],
  variable: "--nf-display", display: "swap", adjustFontFallback: "Times New Roman",
});
const body = localFont({
  src: [{ path: "../fonts/plexsans-400.woff2", weight: "400" }, { path: "../fonts/plexsans-500.woff2", weight: "500" }, { path: "../fonts/plexsans-600.woff2", weight: "600" }],
  variable: "--nf-body", display: "swap", adjustFontFallback: "Arial",
});
const mono = localFont({
  src: [{ path: "../fonts/plexmono-400.woff2", weight: "400" }, { path: "../fonts/plexmono-500.woff2", weight: "500" }],
  variable: "--nf-mono", display: "swap", adjustFontFallback: false,
});

const SITE = process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "https://astroapocalypse.com");

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: "AstroApocalypse · your sky, rewound", template: "%s · AstroApocalypse" },
  description: `Your real birth-night sky, your 2027 by Gochar and Dasha, and a kundli match that roasts you both. Indian astrology, done properly. Free to start; full match ${tierPrice("match")}.`,
  openGraph: { title: "AstroApocalypse", description: "Your sky, rewound to the night you were born.", type: "website" },
  appleWebApp: { capable: true, title: "AstroApocalypse", statusBarStyle: "black-translucent" },
};
export const viewport: Viewport = { themeColor: P.canvas, width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${display.variable} ${body.variable} ${mono.variable} h-full`}>
      <body className="min-h-full flex flex-col relative">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[80] focus:bg-lime-400 focus:px-4 focus:py-3 focus:text-on-cta focus:font-bold">Skip to content</a>
        <Suspense fallback={null}><FilmHeader /></Suspense>
        <div id="main" className="flex flex-1 flex-col">{children}</div>
        <FilmFooter />
        <Toaster />
        <Suspense fallback={null}><PageView /></Suspense>
      </body>
    </html>
  );
}
