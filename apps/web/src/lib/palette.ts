/**
 * Design v3 "Instrument" palette as literal hex, for places that cannot read CSS variables: next/og image routes,
 * canvas drawing (Last Orbit), the web manifest and the viewport themeColor. Mirrors src/styles/tokens.css
 * (docs/design-v3.md §2); change both together. HTML components keep using the CSS variables.
 */
const V3 = {
  paper: "#F2EFE6", paper2: "#E8E4D8", paper3: "#DCD7C8",
  ink: "#14130F", ink2: "#3D3B35", ink3: "#5F5B52",
  rule: "rgba(20, 19, 15, 0.16)", ruleStrong: "#14130F",
  signal: "#FF4A1C", signalPress: "#E63E12", signalInk: "#B02D0A",
  verify: "#1F6B47", error: "#B3261E",
} as const;

export const P = {
  ...V3,
  // ---- legacy names (v1/v2 callers) mapped onto v3, like the CSS aliases in tokens.css ----
  canvas: V3.paper, ink950: V3.paper3, surface1: V3.paper, surface2: V3.paper, surface3: V3.paper2, surface4: V3.paper3,
  bone: V3.ink, bone100: V3.ink2, secondary: V3.ink2, muted: V3.ink3, faint: V3.ink3,
  lime: V3.signal, limeHover: V3.signal, limeShadow: V3.ink,
  pink: V3.signalInk, pinkDeep: V3.signalInk,
  mint: V3.verify, mint300: V3.verify, mint900: V3.paper,
  amber: V3.ink2, info: V3.ink2,
  border: V3.rule, borderStrong: "rgba(20, 19, 15, 0.4)",
} as const;

/** `hex` at `alpha` (0..1) as rgba(), for canvas/OG code that needs a translucent palette colour. */
export function alpha(hex: string, a: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}
