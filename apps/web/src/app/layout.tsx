import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import SiteHeader from "@/components/ux/SiteHeader";

const display = localFont({ src: "../fonts/bricolage.woff2", variable: "--font-display", weight: "200 800" });
const body = localFont({ src: "../fonts/dmsans.woff2", variable: "--font-body", weight: "100 1000" });

const SITE = process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "https://astroapocalypse.com");

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: "AstroApocalypse: check your situationship's kundli",
  description: "Real Vedic chart maths, unreal roasts. Check compatibility with your partner, crush, ex or bestie. Free hook, ₹49 full report.",
  openGraph: { title: "AstroApocalypse", description: "Kindly check your kundli before you text back.", type: "website" },
  appleWebApp: { capable: true, title: "AstroApocalypse", statusBarStyle: "black-translucent" },
};
export const viewport: Viewport = { themeColor: "#18143d", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-full focus:bg-haldi focus:px-4 focus:py-2 focus:text-ink">Skip to content</a>
        <SiteHeader />
        <div id="main" className="flex flex-1 flex-col">{children}</div>
      </body>
    </html>
  );
}
