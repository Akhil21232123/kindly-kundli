import type { Metadata } from "next";
import { CheckFlow } from "@/components/check/CheckFlow";
import "@/components/check/check.css";

export const metadata: Metadata = { title: "Check your match | AstroApocalypse", robots: { index: false } };

/** Standalone check form (links from My checks / emails). The home page embeds the same <CheckFlow/>. */
export default function Page() {
  return (
    <main className="ck-page" style={{ maxWidth: 600, paddingBottom: 128 }}>
      <div className="ck-cover" style={{ marginBottom: 24 }}>
        <div className="ck-headstrip"><span>Form · Compatibility check</span><span>Free result</span></div>
        <h1 className="ck-names" style={{ fontSize: "clamp(44px, 12vw, 72px)" }}>Kindly check your <span style={{ color: "var(--signal-ink)" }}>kundli</span> before you text back.</h1>
      </div>
      <div id="check" className="desk:hidden"><CheckFlow variant="inline" /></div>
      <div id="check-card" className="hidden desk:block"><CheckFlow variant="hero-card" /></div>
    </main>
  );
}
