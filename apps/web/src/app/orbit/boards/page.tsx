import type { Metadata } from "next";
import { Button } from "@/components/ds";
import { Disclaimer, Hero, Page, Strip } from "@/components/extras/ui";
import Boards from "@/components/orbit/Boards";

export const metadata: Metadata = { title: "Last Orbit leaderboards | AstroApocalypse", description: "Daily Doomsday, All-Time, Zodiac Wars and Friends boards." };

export default function BoardsPage() {
  return (
    <Page narrow>
      <Strip n="LO" name="Last Orbit · leaderboards" right="Resets 00:00 IST" className="mb-8" />
      <div className="mb-8 flex items-end justify-between gap-4">
        <Hero kicker="Last Orbit" title="Leaderboards" size="m" />
        <Button href="/orbit" variant="secondary">Play</Button>
      </div>
      <Boards />
      <Disclaimer extra="Scores are points, never spend" />
    </Page>
  );
}
