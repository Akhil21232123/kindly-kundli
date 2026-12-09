import Logo from "@/components/Logo";
import type { Metadata } from "next";
import { Suspense } from "react";
import DecodeForm from "@/components/features/DecodeForm";
import { ownScan } from "@/lib/features/decode";

export const metadata: Metadata = { title: "Kalesh Decoder | AstroApocalypse", description: "Why is my person fighting with me? Both charts + today's planets, decoded." };

type Props = { searchParams: Promise<{ scan?: string | string[] }> };

async function Body({ searchParams }: Props) {
  const sp = await searchParams;
  // Only reuse a scan this visitor created (anon cookie must match); never expose its birth inputs.
  const s = await ownScan(typeof sp.scan === "string" ? sp.scan : null);
  return <DecodeForm scan={s ? { id: s.id, a: s.a_nick, b: s.b_nick } : null} />;
}

export default function Page(props: Props) {
  return (
    <main className="mx-auto w-full max-w-md space-y-6 px-5 pb-16 pt-6">
      <Logo />
      <section className="rise text-center">
        <h1 className="font-display text-[38px] font-extrabold leading-[1.03]">Why is my person <span className="bg-gradient-to-r from-haldi to-coral bg-clip-text text-transparent">fighting with me?</span></h1>
        <p className="mt-3 text-cream/75">Your chart, their chart and today&apos;s sky. We find the planet pair that&apos;s causing the kalesh.</p>
      </section>
      <Suspense fallback={<div className="card h-96" />}><Body {...props} /></Suspense>
    </main>
  );
}
