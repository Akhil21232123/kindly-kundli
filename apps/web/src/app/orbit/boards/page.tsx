import type { Metadata } from "next";
import Boards from "@/components/orbit/Boards";

export const metadata: Metadata = { title: "Last Orbit leaderboards | AstroApocalypse", description: "Daily Doomsday, All-Time, Zodiac Wars and Friends boards." };

export default function BoardsPage() {
  return (
    <main className="mx-auto w-full max-w-md flex-1 space-y-4 px-4 py-5">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-extrabold">Leaderboards</h1>
        <a href="/orbit" className="tap inline-flex items-center rounded-full bg-haldi px-4 text-sm font-extrabold text-ink">Play</a>
      </div>
      <Boards />
    </main>
  );
}
