import type { Metadata } from "next";
import OrbitGame from "@/components/orbit/OrbitGame";

export const metadata: Metadata = {
  title: "Last Orbit: tap, don't die | AstroApocalypse",
  description: "A one-tap arcade game. Saturn clings to a doomed planet. Flip the orbit, dodge the debris, top the Daily Doomsday board.",
  openGraph: { title: "Last Orbit: TAP. DON'T DIE.", description: "One tap. One doomed planet. Daily Doomsday leaderboard.", images: [{ url: "/icon-512.png", width: 512, height: 512 }] },
};

export default function OrbitPage() {
  return (
    <main className="flex flex-1 flex-col">
      <OrbitGame />
    </main>
  );
}
