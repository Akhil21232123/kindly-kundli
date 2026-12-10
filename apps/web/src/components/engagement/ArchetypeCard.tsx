import { Icon, type IconName } from "@/components/ds";
import { pctLabel, type Archetype, type Rarity } from "@/lib/engagement/archetype";

/** Rarity → ring colour from tokens (data layer). Mythic uses solid gold, never the CTA gradient. */
const RARITY: Record<Rarity, string> = {
  Common: "var(--border-default)",
  Rare: "var(--info-400)",
  Epic: "var(--nebula-400)",
  Mythic: "var(--gold-400)",
};
const SET_ICON: Record<Archetype["set"], IconName> = { Fire: "flame", Earth: "pin", Air: "star", Water: "moon" };

/** Collectible archetype card. `real` = share of real users, only passed when ≥500 users exist. */
export default function ArchetypeCard({ a, real, small = false }: { a: Archetype; real?: { pct: number; n: number } | null; small?: boolean }) {
  const ring = RARITY[a.rarity];
  if (small)
    return (
      <div className="flex min-h-24 flex-col items-center justify-center gap-1 rounded-sm border-2 bg-surface-1 p-2 text-center" style={{ borderColor: ring }} title={`${a.name} · ${a.rarity}`}>
        <Icon name={SET_ICON[a.set]} size={18} style={{ color: ring === RARITY.Common ? "var(--text-secondary)" : ring }} />
        <span className="text-[12px] font-bold leading-tight">{a.name}</span>
        <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: ring === RARITY.Common ? "var(--text-muted)" : ring }}>{a.rarity}</span>
      </div>
    );
  return (
    <div className="rounded-lg border-2 bg-surface-1 p-5 desk:p-6" style={{ borderColor: ring, boxShadow: a.rarity === "Common" ? undefined : `0 0 24px -8px ${ring}` }}>
      <div className="flex items-center justify-between gap-3">
        <span className="t-kicker flex items-center gap-2" style={{ color: "var(--text-secondary)" }}><Icon name={SET_ICON[a.set]} size={16} />{a.set} set</span>
        <span className="t-micro rounded-pill border px-3 py-1 font-bold" style={{ borderColor: ring, color: a.rarity === "Common" ? "var(--text-primary)" : ring }}>{a.rarity}</span>
      </div>
      <p className="t-h3 mt-4">{a.name}</p>
      <p className="t-body mt-2 text-secondary">{a.flavour}</p>
      <p className="t-micro mt-3 text-muted">{a.nakshatra} Moon (ruled by {a.lord}) · {a.pattern}</p>
      <p className="t-micro mt-2 text-muted">
        {real
          ? `${pctLabel(real.pct)} of ${real.n.toLocaleString("en-IN")} AstroApocalypse users share this rarity pattern.`
          : `Chance of this pattern: about ${pctLabel(a.probability)} of birth charts (theoretical).`}
        {a.nounFrom === "moon" && " Add a birth time to reveal your Lagna."}
      </p>
    </div>
  );
}
