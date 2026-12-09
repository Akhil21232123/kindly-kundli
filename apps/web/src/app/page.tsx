import { Suspense } from "react";
import ScanForm from "@/components/ScanForm";
import Stats from "@/components/Stats";
import FeatureGrid from "@/components/ux/FeatureGrid";

function SampleCard() {
  return (
    <div className="relative mx-auto w-56 rotate-3 overflow-hidden rounded-3xl p-5 shadow-2xl"
      style={{ background: "linear-gradient(160deg,#18143d,#2b2266 55%,#e8743b 135%)", aspectRatio: "9/16" }}>
      <div className="text-[10px] font-bold tracking-widest">ASTROAPOCALYPSE</div>
      <div className="mt-10 text-center font-display text-lg font-extrabold">Riya × Arjun</div>
      <div className="text-center text-[10px] text-cream/70">Scorpio · Karka moon × Leo · Mesha moon</div>
      <div className="mt-6 text-center font-display text-7xl font-extrabold text-haldi">72<span className="text-xl text-cream/80">/100</span></div>
      <div className="mt-4 text-center text-xs leading-snug">&ldquo;Solid match. Real chemistry, manageable chaos.&rdquo;</div>
      <div className="absolute bottom-4 left-5 text-[10px] text-cream/70">astroapocalypse.com</div>
    </div>
  );
}

const FAQ = [
  ["Is this real astrology?", "The maths is real: planetary positions are computed with Swiss Ephemeris (the engine serious astrology software uses), sidereal Lahiri, and the classical 36-point Guna Milan. The jokes are ours. It's for entertainment, not life decisions."],
  ["What if I don't know the birth time?", "Totally fine. We use the Moon-based Guna Milan, skip lagna claims, and tell you if the missing time could shift the score."],
  ["What do I get for ₹49?", "The exact score, all 8 kootas explained in plain language, Love / Communication / Money / Fights / Red flags / Survival tips, a verdict, a tap-through story mode and HD share cards. One time, no subscription, no auto-renew."],
  ["What happens to the birth details?", "Used only to compute the chart. Auto-deleted after 30 days, never sold. You can delete a check any time."],
];

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-md px-5 pb-16 pt-6">
      <section className="rise relative overflow-hidden text-center">
        <span aria-hidden className="meteor" style={{ top: "4%", left: "92%" }} />
        <span aria-hidden className="meteor" style={{ top: "18%", left: "70%", animationDelay: "1.3s" }} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icon-512.png" alt="A chill Saturn sipping chai while meteors fall" width={150} height={150} className="floaty mx-auto mb-5 rounded-[34px] shadow-2xl shadow-black/40" />
        <h1 className="font-display text-[40px] font-extrabold leading-[1.02] tracking-tight">
          Kindly check your <span className="text-gradient">kundli</span> before you text back.
        </h1>
        <p className="mt-4 text-[17px] text-cream/75">Real Vedic chart maths. Unreal roasts. Find out if your partner, crush, ex or bestie is written in your stars, or just in your DMs.</p>
        <a href="#check" className="btn-primary btn-shine mt-6">Check your kundli · free</a>
        <p className="mt-2 text-xs text-cream/55">Free peek, no login. Full report ₹49 one-time if you want it.</p>
        <div className="mt-3 flex justify-center"><Stats /></div>
      </section>

      <section className="my-10" aria-label="Sample share card">
        <SampleCard />
        <p className="mt-4 text-center text-xs text-cream/55">Sample card. Yours gets your real score and your own roast.</p>
      </section>

      <section className="mb-10 grid grid-cols-2 gap-3 text-sm">
        <div className="card p-4">
          <div className="text-xs font-bold uppercase tracking-widest text-haldi">Free</div>
          <ul className="mt-2 space-y-1 text-cream/85"><li>☀️ Sun, moon, nakshatra</li><li>🔥 A roast each</li><li>👀 3 chart teasers</li><li>🔢 Score&apos;s first digit</li></ul>
        </div>
        <div className="card glow-ring p-4">
          <div className="text-xs font-bold uppercase tracking-widest text-haldi">₹49 report</div>
          <ul className="mt-2 space-y-1 text-cream/85"><li>💯 Exact score /100</li><li>🪐 All 8 kootas</li><li>🚩 Fights, red flags, tips</li><li>📲 Story mode + cards</li></ul>
        </div>
      </section>

      <section className="rise scroll-mt-20" aria-label="Compatibility check">
        <h2 className="mb-4 font-display text-2xl font-extrabold">Who&apos;s it this time?</h2>
        <Suspense fallback={<div className="card h-96" />}>
          <ScanForm />
        </Suspense>
      </section>

      <section className="mt-14 space-y-4">
        <h2 className="font-display text-2xl font-extrabold">More chaos, same stars</h2>
        <FeatureGrid skip="/#check" />
      </section>

      <section className="mt-14 space-y-4">
        <h2 className="font-display text-2xl font-extrabold">How it works</h2>
        {[
          ["1", "Enter both birthdays", "Time optional. City from the list."],
          ["2", "Get roasted, free", "Your signs, your moon rashi, a roast each and a sneak peek of the score."],
          ["3", "Unlock the kalesh report", "₹49 via UPI, one time. Exact score, 8 kootas, red flags, survival tips, story mode, share cards."],
        ].map(([n, t, d]) => (
          <div key={n} className="card flex gap-4 p-4">
            <div className="font-display text-3xl font-extrabold text-haldi">{n}</div>
            <div><div className="font-bold">{t}</div><div className="text-sm text-cream/70">{d}</div></div>
          </div>
        ))}
      </section>

      <section className="mt-14 space-y-3">
        <h2 className="font-display text-2xl font-extrabold">FAQ</h2>
        {FAQ.map(([q, a]) => (
          <details key={q} className="card p-4">
            <summary className="tap flex cursor-pointer items-center font-semibold">{q}</summary>
            <p className="mt-2 text-sm text-cream/75">{a}</p>
          </details>
        ))}
      </section>

      <footer className="mt-14 space-y-2 text-center text-xs text-cream/50">
        <p>For entertainment only. Not advice on health, money, relationships or marriage.</p>
        <p><a href="/privacy" className="underline">Privacy</a> · <a href="/terms" className="underline">Terms</a> · 18+ only</p>
      </footer>
    </main>
  );
}
