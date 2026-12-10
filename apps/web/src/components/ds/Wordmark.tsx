/** "AstroApocalypse" wordmark: display 800, "Apocalypse" in --gold-400 (PRD 03 §5.2). Server-safe. */
export function Wordmark({ className }: { className?: string }) {
  return <span className={`ds-wordmark${className ? ` ${className}` : ""}`}>Astro<span className="ds-wordmark__gold">Apocalypse</span></span>;
}
export default Wordmark;
