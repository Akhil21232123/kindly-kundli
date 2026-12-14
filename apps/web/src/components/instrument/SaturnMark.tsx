/**
 * Brand mark (design v3 §6): a technical line drawing of Saturn. The ring's back arc is hidden behind the planet,
 * the front arc crosses over it; a single signal dot marks the ring's front-right intersection.
 * Pure SVG, server-safe. `tone="paper"` for use on ink backgrounds.
 */
export function SaturnMark({ size = 24, tone = "ink", className, title }: { size?: number; tone?: "ink" | "paper"; className?: string; title?: string }) {
  const c = tone === "ink" ? "var(--ink, #14130F)" : "var(--paper, #F2EFE6)";
  const bg = tone === "ink" ? "var(--paper, #F2EFE6)" : "var(--ink, #14130F)";
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" className={className} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <g fill="none" stroke={c} strokeWidth={2.4} strokeLinecap="square">
        {/* ring, back half (drawn first, hidden by the planet) */}
        <ellipse cx={24} cy={24} rx={21} ry={7.2} transform="rotate(-18 24 24)" />
        <circle cx={24} cy={24} r={12.2} fill={bg} />
        {/* ring, front half over the planet */}
        <path d="M43.97 17.51A21 7.2 -18 0 1 4.03 30.49" />
      </g>
      <circle cx={34.6} cy={28.4} r={2.6} fill="var(--signal, #FF4A1C)" />
    </svg>
  );
}
