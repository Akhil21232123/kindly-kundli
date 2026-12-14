"use client";
/**
 * Share card (PRD 01 §3.4 / §3.5.4, design v3): a printed slip, 300 × 400 (mobile) / 280 × 380 (≥ 1024).
 * variant "canvas" (paper, ink border) or "paper" (paper-2). Mono header strip with the Saturn mark; score in mono;
 * a "?" in score.text is a locked digit rendered as a solid ink redaction cell. `reveal` fades the first digit in. `tilt` rotates the card (deg).
 * Names truncate at 14 characters with an ellipsis.
 */
import type { CSSProperties } from "react";
import { SaturnMark } from "@/components/instrument/SaturnMark";

export type ShareCardProps = {
  names: string[] | string;
  signs?: string[] | string;
  score: { text: string; label?: string };
  line: string;
  variant?: "canvas" | "paper";
  tilt?: number;
  /** Small label above the names, e.g. "Partner check". */
  kicker?: string;
  reveal?: boolean;
  className?: string;
  style?: CSSProperties;
};

const trunc = (s: string) => (s.length > 14 ? `${s.slice(0, 13).trimEnd()}…` : s);

/** A locked digit: a solid ink redaction cell (design v3 §9: no digits before payment). */
function SlotDigit() {
  return <span className="ds-share__slot" aria-hidden="true" />;
}

export function ShareCard({ names, signs, score, line, variant = "canvas", tilt = 0, kicker, reveal, className, style }: ShareCardProps) {
  const list = (Array.isArray(names) ? names : [names]).map(trunc);
  const signLine = Array.isArray(signs) ? signs.join(" × ") : signs;
  const [main, suffix] = score.text.includes("/") ? [score.text.slice(0, score.text.indexOf("/")), score.text.slice(score.text.indexOf("/"))] : [score.text, ""];
  const locked = main.includes("?");
  const spoken = locked ? `Score starts with ${main.replace(/\?/g, "").split("").join(" ")}, rest locked` : `Score ${score.text}`;
  return (
    <figure className={`ds-share ds-share--${variant}${list.join("").length > 16 ? " ds-share--long" : ""}${className ? ` ${className}` : ""}`} style={{ ...(tilt ? { rotate: `${tilt}deg` } : {}), ...style }}>
      <div className="ds-share__top">
        <SaturnMark size={20} />
        <span className="ds-share__brand">AstroApocalypse</span>
        {kicker && <span className="ds-share__kicker">{kicker}</span>}
      </div>
      <figcaption className="ds-share__names">
        {list.map((n, i) => (
          <span key={i}>{i > 0 && <span className="ds-share__x" aria-label="and"> × </span>}<span className="ds-share__name">{n}</span></span>
        ))}
      </figcaption>
      {signLine && <p className="ds-share__signs">{signLine}</p>}
      <p className="ds-share__score" aria-label={spoken}>
        <span aria-hidden="true" className="ds-share__num">
          {main.split("").map((c, i) => (c === "?" ? <SlotDigit key={i} /> : <span key={i} className={reveal && i === 0 ? "ds-share__land" : undefined}>{c}</span>))}
        </span>
        {suffix && <span aria-hidden="true" className="ds-share__of">{suffix}</span>}
      </p>
      {score.label && <p className="ds-share__label">{score.label}</p>}
      <p className="ds-share__line">{line}</p>
      <div className="ds-share__foot">
        <span>astroapocalypse.com</span>
        <span>For entertainment only</span>
      </div>
    </figure>
  );
}
export default ShareCard;
