/* eslint-disable @next/next/no-img-element */
/**
 * Brand mark. The global <SiteHeader /> (in layout.tsx) already shows it, so when a page renders
 * <Logo /> as the first child of <main>, globals.css hides that duplicate (`.page-logo`).
 * Pass `inHeader` when using it inside a header that should always show it.
 */
export default function Logo({ twinkle = false, inHeader = false }: { twinkle?: boolean; inHeader?: boolean }) {
  return (
    <a href="/" aria-label="AstroApocalypse home"
      className={`${inHeader ? "" : "page-logo "}tap flex items-center gap-2 font-display text-lg font-extrabold tracking-tight text-cream`}>
      <img src="/logo-96.png" alt="" width={36} height={36} className="rounded-full" />
      <span>Astro<span className="text-haldi">Apocalypse</span>{twinkle && <span className="twinkle text-haldi">✦</span>}</span>
    </a>
  );
}
