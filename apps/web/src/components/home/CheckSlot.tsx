"use client";
/**
 * Exactly ONE <CheckFlow/> on the page (unique ids, one interactive form):
 *  - < 1024px: the inline variant in S4 (#check). SSR renders this one (server snapshot = mobile).
 *  - ≥ 1024px: the hero-card variant in the desktop hero (#check-card). Until hydration tells us we're on
 *    desktop, the card slot shows a same-size skeleton, so the swap causes no layout shift.
 * The inactive slot renders nothing (and its container is display:none at that breakpoint).
 */
import { CheckFlow } from "@/components/check/CheckFlow";
import { Skeleton, SkeletonText, useIsDesktop } from "@/components/ds";

export function CheckSlot({ variant }: { variant: "inline" | "hero-card" }) {
  const desktop = useIsDesktop();
  if (variant === "hero-card") return desktop ? <CheckFlow variant="hero-card" /> : <CardSkeleton />;
  return desktop ? null : <CheckFlow variant="inline" />;
}

function CardSkeleton() {
  return (
    <div className="hm-cardskel" aria-hidden="true">
      <Skeleton width="58%" height={26} />
      <Skeleton width="30%" height={14} style={{ marginTop: 12 }} />
      <div className="hm-cardskel__row">
        {[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} height={44} radius={999} />)}
      </div>
      <Skeleton height={48} radius={12} style={{ marginTop: 24 }} />
      <Skeleton height={48} radius={12} style={{ marginTop: 16 }} />
      <Skeleton height={48} radius={12} style={{ marginTop: 16 }} />
      <SkeletonText lines={2} className="hm-cardskel__txt" />
      <Skeleton height={56} radius={999} style={{ marginTop: "auto" }} />
    </div>
  );
}
