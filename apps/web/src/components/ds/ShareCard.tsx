"use client";
/**
 * Share card (PRD 03 §3.4, PRD 01 §3.4 / §3.5.4): on screen 300 × 400 (mobile) / 280 × 380 (≥ 1024).
 * variant "canvas" (flat midnight) or "paper" (bone, for exports/receipts). Score in mono; a "?" in score.text is a
 * locked digit rendered as a blurred slot-machine glyph cycling 0–9 every 90ms (static under reduced motion).
 * `reveal` lands the first digit with a spring (scale .6 → 1, 320ms). `tilt` rotates the card (deg).
 * Names truncate at 14 characters with an ellipsis.
 */
import { useEffect, useState, type CSSProperties } from "react";
import { useReducedMotion } from "./hooks";
import { MascotMark } from "./Mascot";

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

function SlotDigit() {
  const rm = useReducedMotion();
  const [d, setD] = useState(7);
  useEffect(() => {
    if (rm) return;
    const t = window.setInterval(() => setD((x) => (x + 3) % 10), 90);
    return () => clearInterval(t);
  }, [rm]);
  return <span className="ds-share__slot" aria-hidden="true">{rm ? "?" : d}</span>;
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
        <MascotMark size={24} />
        <span className="ds-share__brand">Astro<b>Apocalypse</b></span>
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
