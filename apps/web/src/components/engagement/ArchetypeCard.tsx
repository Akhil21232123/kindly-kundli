import { pctLabel, type Archetype, type Rarity } from "@/lib/engagement/archetype";

/** Rarity → rule weight (ink only; Mythic gets the signal mark). */
const RULE: Record<Rarity, string> = { Common: "1px solid var(--rule)", Rare: "1px solid var(--ink)", Epic: "2px solid var(--ink)", Mythic: "2px solid var(--ink)" };

/** Collectible archetype card as a panel. `real` = share of real users, only passed when ≥500 users exist. */
export default function ArchetypeCard({ a, real, small = false }: { a: Archetype; real?: { pct: number; n: number } | null; small?: boolean }) {
  if (small)
    return (
      <div className="flex min-h-24 flex-col justify-between gap-1 bg-paper p-2" style={{ border: RULE[a.rarity] }} title={`${a.name} · ${a.rarity}`}>
        <span className="x-label" style={a.rarity === "Mythic" ? { color: "var(--signal-ink)" } : undefined}>{a.rarity}</span>
        <span className="text-[13px] font-semibold leading-tight">{a.name}</span>
        <span className="x-micro">{a.set}</span>
      </div>
    );
  return (
    <div className="bg-paper" style={{ border: RULE[a.rarity] }}>
      <div className="x-panel__head" style={{ borderBottom: "1px solid var(--rule)" }}>
        <span>{a.set} set</span>
        <span style={a.rarity === "Mythic" ? { color: "var(--signal-ink)" } : undefined}>{a.rarity}</span>
      </div>
      <div className="x-panel__body">
        <p className="x-h2">{a.name}</p>
        <p className="x-body x-2">{a.flavour}</p>
        <p className="x-micro">{a.nakshatra} Moon (ruled by {a.lord}) · {a.pattern}</p>
        <p className="x-micro">
          {real
            ? `${pctLabel(real.pct)} of ${real.n.toLocaleString("en-IN")} AstroApocalypse users share this rarity pattern.`
            : `Chance of this pattern: about ${pctLabel(a.probability)} of birth charts (theoretical).`}
          {a.nounFrom === "moon" && " Add a birth time to reveal your Lagna."}
        </p>
      </div>
    </div>
  );
}
