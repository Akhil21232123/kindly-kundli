/** Skeleton block with a 1.2s shimmer (PRD 01 §6.2). Static under reduced motion. Server-safe. */
import type { CSSProperties } from "react";

export function Skeleton({ width = "100%", height = 16, radius = 8, className, style }: {
  width?: number | string; height?: number | string; radius?: number | string; className?: string; style?: CSSProperties;
}) {
  return <span aria-hidden="true" className={`ds-skel${className ? ` ${className}` : ""}`} style={{ width, height, borderRadius: radius, ...style }} />;
}
/** n text lines, last one shorter. */
export function SkeletonText({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <span className={`ds-skel-lines${className ? ` ${className}` : ""}`} aria-hidden="true">
      {Array.from({ length: lines }, (_, i) => <Skeleton key={i} height={14} width={i === lines - 1 ? "62%" : "100%"} />)}
    </span>
  );
}
export default Skeleton;
