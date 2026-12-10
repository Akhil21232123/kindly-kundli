import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckResult, ResultSkeleton } from "@/components/check/CheckResult";

// Static metadata keeps the shell instant (Cache Components). Share previews use /c/[id], which has the card OG image.
export const metadata: Metadata = {
  title: "Our kundli result | AstroApocalypse",
  description: "Kindly check your kundli before you text back.",
  robots: { index: false },
};

/** Static shell = server-rendered skeleton (PRD 01 AC-57); the client view reads the id and renders from cache or API. */
export default function Page() {
  return (
    <main id="check-result" className="flex-1">
      <Suspense fallback={<ResultSkeleton />}>
        <CheckResult />
      </Suspense>
    </main>
  );
}
