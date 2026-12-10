import Logo from "@/components/Logo";
import type { Metadata } from "next";
import SquadForm from "@/components/features/SquadForm";
import { TIERS, tierPrice } from "@/lib/pricing";

export const metadata: Metadata = { title: "Squad Report | AstroApocalypse", description: "Who's the Glue, who's the Drama Starter? Your friend group's kundli, decoded." };

export default function Page() {
  return (
    <main className="mx-auto w-full max-w-md space-y-6 px-5 pb-16 pt-6">
      <Logo />
      <section className="rise text-center">
        <h1 className="font-display text-[38px] font-extrabold leading-[1.03]">Your squad&apos;s <span className="bg-gradient-to-r from-haldi to-coral bg-clip-text text-transparent">kundli</span>, finally exposed.</h1>
        <p className="mt-3 text-cream/75">3 friends. Each adds only their own details. Find the Glue, the Drama Starter and the Chaos Agent.</p>
      </section>
      <div className="grid grid-cols-3 gap-2 text-center text-xs">
        {[["1", "Create the squad"], ["2", "Friends join by link"], ["3", "One person unlocks for all"]].map(([n, t]) => (
          <div key={n} className="card p-3"><div className="font-display text-xl font-extrabold text-haldi">{n}</div>{t}</div>
        ))}
      </div>
      <SquadForm mode="create" />
      <p className="text-center text-xs text-cream/50">{tierPrice("squad")} for {TIERS.squad.people.toLowerCase()}. For entertainment only.</p>
    </main>
  );
}
