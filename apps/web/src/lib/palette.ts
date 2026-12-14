/**
 * v4 "Cinematic cosmic" palette as literal hex for places that cannot read CSS variables: next/og image routes,
 * canvas drawing (the sky), the web manifest and the viewport themeColor. Mirrors src/styles/tokens.css;
 * change both together. Legacy key names are kept: lime = bone primary, pink = sindoor accent, mint = sage.
 */
export const P = {
  canvas: "#04050A", ink950: "#020203", surface1: "#090A10", surface2: "#0E1017", surface3: "#161821", surface4: "#22252F",
  bone: "#EDE9E1", bone100: "#DDD8CD", secondary: "#C9C5BC", muted: "#9D998F", faint: "#7B786F",
  lime: "#EDE9E1", limeHover: "#FFFFFF", limeShadow: "#000000",
  pink: "#D9532F", pinkDeep: "#8F2F17",
  mint: "#9CC5A4", mint300: "#C4DEC9", mint900: "#0F1712",
  amber: "#D8B56A", error: "#E86A4C", info: "#A9B8D6",
  sindoor: "#D9532F", brass: "#D8B56A", glow: "#784A26",
  border: "rgba(237, 233, 225, 0.10)", borderStrong: "rgba(237, 233, 225, 0.26)",
} as const;

/** `hex` at `alpha` (0..1) as rgba(), for canvas/OG code that needs a translucent palette colour. */
export function alpha(hex: string, a: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}
