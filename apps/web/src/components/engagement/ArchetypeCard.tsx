import { pctLabel, type Archetype, type Rarity } from "@/lib/engagement/archetype";

const RARITY_STYLE: Record<Rarity, { ring: string; chip: string }> = {
  Common: { ring: "border-white/15", chip: "bg-white/15 text-cream" },
  Rare: { ring: "border-sky-300/60", chip: "bg-sky-300 text-ink" },
  Epic: { ring: "border-fuchsia-300/70 shadow-[0_0_24px_-6px_rgba(232,121,249,.6)]", chip: "bg-fuchsia-300 text-ink" },
  Mythic: { ring: "border-haldi shadow-[0_0_30px_-4px_rgba(255,209,102,.8)]", chip: "bg-gradient-to-r from-haldi to-coral text-ink" },
};
const SET_EMOJI = { Fire: "🔥", Earth: "🌱", Air: "💨", Water: "🌊" } as const;

/** Collectible archetype card. `real` = share of real users, only passed when ≥500 users exist. */
export default function ArchetypeCard({ a, real, small = false }: { a: Archetype; real?: { pct: number; n: number } | null; small?: boolean }) {
  const s = RARITY_STYLE[a.rarity];
  if (small)
    return (
      <div className={`rounded-2xl border bg-white/5 p-2 text-center ${s.ring}`} title={`${a.name} · ${a.rarity}`}>
        <div className="text-lg">{SET_EMOJI[a.set]}</div>
        <div className="text-[11px] font-bold leading-tight">{a.name}</div>
        <div className={`mx-auto mt-1 w-fit rounded-full px-2 text-[9px] font-bold ${s.chip}`}>{a.rarity}</div>
      </div>
    );
  return (
    <div className={`rounded-3xl border-2 bg-gradient-to-br from-plum to-ink p-5 ${s.ring}`}>
      <div className="flex items-center justify-between text-xs font-bold uppercase tracking-widest">
        <span>{SET_EMOJI[a.set]} {a.set} set</span>
        <span className={`rounded-full px-3 py-1 ${s.chip}`}>{a.rarity}</span>
      </div>
      <div className="mt-4 font-display text-2xl font-extrabold leading-tight">{a.name}</div>
      <p className="mt-2 text-sm text-cream/80">{a.flavour}</p>
      <div className="mt-3 text-xs text-cream/60">{a.nakshatra} Moon (ruled by {a.lord}) · {a.pattern}</div>
      <div className="mt-2 text-xs text-cream/60">
        {real
          ? `${pctLabel(real.pct)} of ${real.n.toLocaleString("en-IN")} AstroApocalypse users share this rarity pattern.`
          : `Chance of this pattern: about ${pctLabel(a.probability)} of birth charts (theoretical).`}
        {a.nounFrom === "moon" && " Add a birth time to reveal your Lagna."}
      </div>
    </div>
  );
}
