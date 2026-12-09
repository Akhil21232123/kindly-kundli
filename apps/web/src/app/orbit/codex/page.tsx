import type { Metadata } from "next";
import Codex from "@/components/orbit/Codex";

export const metadata: Metadata = { title: "Last Orbit codex & locker | AstroApocalypse", description: "Obituaries discovered, titles and cosmetics earned." };

export default function CodexPage() {
  return (
    <main className="mx-auto w-full max-w-md flex-1 space-y-4 px-4 py-5">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-extrabold">Codex & locker</h1>
        <a href="/orbit" className="tap inline-flex items-center rounded-full bg-haldi px-4 text-sm font-extrabold text-ink">Play</a>
      </div>
      <Codex />
    </main>
  );
}
