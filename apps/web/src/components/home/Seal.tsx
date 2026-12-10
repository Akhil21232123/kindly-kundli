/**
 * Guarantee seal (PRD 03 §1.3): 64px circle, --trust-900 fill, 2px --trust-500 ring, 12px/700 --trust-300 text on
 * a circular path ("24-HOUR REFUND · NO FORMS ·"), shield glyph in the centre. Only when the refund policy is on.
 * `pulse` = scale 1 → 1.04 → 1 once over 600ms (PRD 02 §4.6). Server-safe.
 */
import { useId } from "react";
import { Icon } from "@/components/ds/Icon";

export function Seal({ pulse, size = 64 }: { pulse?: boolean; size?: number }) {
  const id = `seal${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <span className={`hm-seal${pulse ? " is-pulse" : ""}`} style={{ width: size, height: size }} role="img" aria-label="24-hour refund, no forms">
      <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true">
        <defs><path id={id} d="M32 32m-23 0a23 23 0 1 1 46 0a23 23 0 1 1-46 0" /></defs>
        <circle cx="32" cy="32" r="31" className="hm-seal__bg" />
        <text className="hm-seal__txt"><textPath href={`#${id}`} textLength="142">24-HOUR REFUND · NO FORMS ·</textPath></text>
      </svg>
      <Icon name="shield" size={Math.round(size * 0.34)} className="hm-seal__icon" />
    </span>
  );
}
