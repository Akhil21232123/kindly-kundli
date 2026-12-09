import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

const display = localFont({ src: "../fonts/bricolage.woff2", variable: "--font-display", weight: "200 800" });
const body = localFont({ src: "../fonts/dmsans.woff2", variable: "--font-body", weight: "100 1000" });

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://astroapocalypse.com";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: "AstroApocalypse: check your situationship's kundli",
  description: "Real Vedic chart maths, unreal roasts. Check compatibility with your partner, crush, ex or bestie. Free hook, ₹49 full report.",
  openGraph: { title: "AstroApocalypse", description: "Kindly check your kundli before you text back.", type: "website" },
  appleWebApp: { capable: true, title: "AstroApocalypse", statusBarStyle: "black-translucent" },
};
export const viewport: Viewport = { themeColor: "#18143d", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
