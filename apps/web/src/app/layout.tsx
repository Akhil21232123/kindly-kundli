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

// PRD 03 §2.1: Bricolage Grotesque (display) + DM Sans (body), JetBrains Mono for numbers (digits/symbols subset;
// ₹ is not in the subset and falls back to DM Sans). swap + size-adjusted Arial fallback keep CLS < 0.05.
const display = localFont({ src: "../fonts/bricolage.woff2", variable: "--nf-display", weight: "200 800", display: "swap", adjustFontFallback: "Arial" });
const body = localFont({ src: "../fonts/dmsans.woff2", variable: "--nf-body", weight: "100 1000", display: "swap", adjustFontFallback: "Arial" });
const mono = localFont({
  src: [{ path: "../fonts/jbmono-500.woff2", weight: "500" }, { path: "../fonts/jbmono-700.woff2", weight: "700" }],
  variable: "--nf-mono", display: "swap", adjustFontFallback: false,
});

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
    <html lang="en" data-scroll-behavior="smooth" className={`${display.variable} ${body.variable} ${mono.variable} h-full`}>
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
