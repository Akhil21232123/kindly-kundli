import Logo from "@/components/Logo";
import type { Metadata } from "next";
import { Suspense } from "react";
import RoastForm from "@/components/features/RoastForm";
import { fromNick } from "@/lib/features/roast";

export const metadata: Metadata = { title: "Rashi Roast | AstroApocalypse", description: "Get roasted by your own kundli. Sun, moon, nakshatra and lagna, all computed, all judging you." };

type Props = { searchParams: Promise<{ from?: string | string[] }> };

async function Body({ searchParams }: Props) {
  const sp = await searchParams;
  const from = await fromNick(typeof sp.from === "string" ? sp.from : null);
  return (
    <>
      <section className="rise text-center">
        {from ? (
          <>
            <div className="text-xs uppercase tracking-widest text-haldi">Roast challenge</div>
            <h1 className="mt-2 font-display text-[36px] font-extrabold leading-[1.05]">{from.nick} got roasted by their kundli. <span className="text-haldi">Your turn.</span></h1>
            <p className="mt-3 text-cream/75">Enter your own details. Then roast them back.</p>
          </>
        ) : (
          <>
            <h1 className="font-display text-[40px] font-extrabold leading-[1.02]">Get roasted by your <span className="bg-gradient-to-r from-haldi to-coral bg-clip-text text-transparent">own kundli</span>.</h1>
            <p className="mt-3 text-cream/75">Real sun, moon, nakshatra and lagna. Pick your heat level. The stars have notes.</p>
          </>
        )}
      </section>
      <RoastForm from={from} />
    </>
  );
}

export default function Page(props: Props) {
  return (
    <main className="mx-auto w-full max-w-md space-y-6 px-5 pb-16 pt-6">
      <Logo />
      <Suspense fallback={<div className="card h-96" />}><Body {...props} /></Suspense>
    </main>
  );
}
