"use client";
/**
 * The mascot is retired in design v3 (§6). <Mascot/> keeps its API so existing pages compile, but renders an empty,
 * zero-size span: no image, no animation, nothing announced. celebrate() is a no-op. <MascotMark/> is the Saturn mark.
 */
import { useImperativeHandle, type CSSProperties, type Ref, type RefObject } from "react";
import { SaturnMark } from "@/components/instrument/SaturnMark";
import type { PoseId, PoseName } from "./mascot/meta";

export type MascotPose = PoseId | PoseName;
export type MascotHandle = { celebrate: () => void };
export type MascotProps = {
  pose?: MascotPose;
  size?: number;
  gazeAt?: RefObject<HTMLElement | null>;
  animated?: boolean;
  isTyping?: boolean;
  label?: string;
  decorative?: boolean;
  className?: string;
  style?: CSSProperties;
  ref?: Ref<MascotHandle>;
};

export function Mascot({ className, ref }: MascotProps) {
  useImperativeHandle(ref, () => ({ celebrate() { /* retired */ } }), []);
  return <span className={`ds-mascot${className ? ` ${className}` : ""}`} aria-hidden="true" />;
}

/** Brand mark (design v3 §6): the line-drawn Saturn. */
export function MascotMark({ size = 28, className }: { size?: number; className?: string }) {
  return <SaturnMark size={size} className={className} />;
}

export default Mascot;
