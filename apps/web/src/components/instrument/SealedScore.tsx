"use client";
/**
 * The locked score (design v3 §7.5). Sealed: a solid ink redaction block with no digits at all.
 * Unsealed (after payment): the block splits into slats that rotate open like a venetian blind and the
 * split-flap lands on the real score.
 */
import { SplitFlap } from "./SplitFlap";
import "./instrument.css";

type Props = { sealed: boolean; value?: number | null; max?: number; size?: "L" | "XL"; className?: string };
const SLATS = 7;

export function SealedScore({ sealed, value = null, max = 100, size = "XL", className }: Props) {
  const open = !sealed && value != null;
  return (
    <div className={`ss ss-${size} ${open ? "is-open" : ""} ${className ?? ""}`}>
      <div className="ss-win">
        <span className="ss-val">{open ? <SplitFlap value={String(Math.round(value!))} flips={10} label={`${Math.round(value!)} out of ${max}`} /> : <span className="sr-only">Score sealed until you unlock</span>}</span>
        <span className="ss-blind" aria-hidden="true">
          {Array.from({ length: SLATS }, (_, i) => <i key={i} style={{ transitionDelay: `${i * 30}ms` }} />)}
        </span>
      </div>
      <span className="ss-max" aria-hidden="true">/{max}</span>
      <span className="ss-label">{open ? "SCORE · UNSEALED" : "SEALED · UNLOCK TO READ"}</span>
    </div>
  );
}
