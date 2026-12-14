"use client";
/** /how-we-calculate figure: today's sky on the sidereal dial (real /api/sky data), mounted when scrolled into view. */
import { ZodiacWheel } from "@/components/instrument";
import { InView } from "./InView";
import { istStamp, useSky } from "./sky";

export function LiveWheel() {
  const sky = useSky();
  return (
    <>
      <InView className="pz__dial">
        <ZodiacWheel bodies={sky?.bodies ?? null} size={520} />
      </InView>
      <span className="sr-only">{sky?.at ? `Positions computed ${istStamp(new Date(sky.at))}` : ""}</span>
    </>
  );
}
