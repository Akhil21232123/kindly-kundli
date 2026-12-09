/* eslint-disable @next/next/no-img-element */
export default function Logo({ twinkle = false }: { twinkle?: boolean }) {
  return (
    <a href="/" className="flex items-center gap-2 font-display text-lg font-extrabold tracking-tight text-cream">
      <img src="/logo-96.png" alt="" width={36} height={36} className="rounded-full" />
      <span>Astro<span className="text-haldi">Apocalypse</span>{twinkle && <span className="twinkle text-haldi">✦</span>}</span>
    </a>
  );
}
