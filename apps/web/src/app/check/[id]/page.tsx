import type { Metadata } from "next";
import { Suspense } from "react";
import { PairResult, PairSkeleton } from "@/components/pair/PairResult";

// Static metadata keeps the shell instant (Cache Components). Share previews use /c/[id], which has the card OG image.
export const metadata: Metadata = {
  title: "Kundli Milan Rasid | AstroApocalypse",
  description: "Two birth skies, one receipt. The love calculator with real maths.",
  robots: { index: false },
};

/** Static shell (dark scene); the client view reads the id and renders from cache or the API. */
export default function Page() {
  return (
    <main id="check-result" className="flex-1">
      <Suspense fallback={<PairSkeleton />}>
        <PairResult />
      </Suspense>
    </main>
  );
}
