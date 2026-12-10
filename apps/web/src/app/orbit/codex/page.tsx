import type { Metadata } from "next";
import { Button } from "@/components/ds";
import Codex from "@/components/orbit/Codex";

export const metadata: Metadata = { title: "Last Orbit codex & locker | AstroApocalypse", description: "Obituaries discovered, titles and cosmetics earned." };

export default function CodexPage() {
  return (
    <main className="mx-auto w-full max-w-[640px] flex-1 space-y-5 px-4 pb-16 pt-6 min-[390px]:px-5 desk:pt-12">
      <div className="flex items-end justify-between gap-4">
        <div><p className="t-kicker">Last Orbit</p><h1 className="t-h2 mt-1">Codex & locker</h1></div>
        <Button href="/orbit" variant="secondary" iconRight="arrow-right">Play</Button>
      </div>
      <Codex />
      <p className="t-legal pt-4 text-center text-muted">For entertainment only.</p>
    </main>
  );
}
