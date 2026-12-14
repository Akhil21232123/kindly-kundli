/** Wordmark (design v3 §5): ASTROAPOCALYPSE in Archivo wdth 75 / 800, caps via CSS (text stays "AstroApocalypse"). Server-safe. */
export function Wordmark({ className }: { className?: string }) {
  return <span className={`ds-wordmark${className ? ` ${className}` : ""}`}>Astro<span className="ds-wordmark__hl">Apocalypse</span></span>;
}
export default Wordmark;
