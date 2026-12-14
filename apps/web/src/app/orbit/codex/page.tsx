import type { Metadata } from "next";
import { Button } from "@/components/ds";
import { Disclaimer, Hero, Page, Strip } from "@/components/extras/ui";
import Codex from "@/components/orbit/Codex";

export const metadata: Metadata = { title: "Last Orbit codex & locker | AstroApocalypse", description: "Obituaries discovered, titles and cosmetics earned." };

export default function CodexPage() {
  return (
    <Page narrow>
      <Strip n="LO" name="Last Orbit · codex and locker" right="Earned, never sold" className="mb-8" />
      <div className="mb-8 flex items-end justify-between gap-4">
        <Hero kicker="Last Orbit" title="Codex & locker" size="m" />
        <Button href="/orbit" variant="secondary">Play</Button>
      </div>
      <Codex />
      <Disclaimer extra="Cosmetic only" />
    </Page>
  );
}
