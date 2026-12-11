import type { Metadata } from "next";
import { CheckFlow } from "@/components/check/CheckFlow";

export const metadata: Metadata = { title: "Check your match | AstroApocalypse", robots: { index: false } };

/** Standalone check form (links from My checks / emails). The home page embeds the same <CheckFlow/>. */
export default function Page() {
  return (
    <main className="mx-auto w-full max-w-[560px] px-5 pb-32 pt-6 desk:max-w-[560px] desk:pt-12">
      <p className="t-kicker mb-2">Real astrology logic. Unreal fun.</p>
      <h1 className="t-h2 mb-6">Kindly check your <span className="t-accent">kundli</span> before you text back.</h1>
      <div id="check" className="desk:hidden"><CheckFlow variant="inline" /></div>
      <div id="check-card" className="hidden desk:block"><CheckFlow variant="hero-card" /></div>
    </main>
  );
}
