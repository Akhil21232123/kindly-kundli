/**
 * "Midnight lime" palette as literal hex for places that cannot read CSS variables: next/og image routes,
 * canvas drawing (Last Orbit), the web manifest and the viewport themeColor. Mirrors src/styles/tokens.css;
 * change both together. Components that render HTML must keep using the CSS variables / Tailwind theme names.
 */
export const P = {
  canvas: "#0B0B0F", ink950: "#060608", surface1: "#111117", surface2: "#16161D", surface3: "#1F1F28", surface4: "#2A2A35",
  bone: "#F2F0E9", bone100: "#E2DFD4", secondary: "#CFCDC5", muted: "#A9A79F", faint: "#8A8880",
  lime: "#C6F432", limeHover: "#D4FF4A", limeShadow: "#4E6010",
  pink: "#FF4FA0", pinkDeep: "#B3166A",
  mint: "#3DDC97", mint300: "#86F0C0", mint900: "#0E1F18",
  amber: "#FFC83D", error: "#FF5A5F", info: "#7AB8FF",
  border: "rgba(242, 240, 233, 0.10)", borderStrong: "rgba(242, 240, 233, 0.18)",
} as const;

/** `hex` at `alpha` (0..1) as rgba(), for canvas/OG code that needs a translucent palette colour. */
export function alpha(hex: string, a: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}
