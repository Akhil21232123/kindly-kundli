"use client";
/** One mascot instance that is 120px on mobile and `desk` px from 1024 (PRD 03 §5.4 sizing). */
import { Mascot, useIsDesktop, type MascotPose } from "@/components/ds";

export function HeroMascot({ pose = "hero", mobile = 120, desk = 220, className = "" }: { pose?: MascotPose; mobile?: number; desk?: number; className?: string }) {
  const isDesk = useIsDesktop();
  return <Mascot pose={pose} size={isDesk ? desk : mobile} className={className} />;
}
