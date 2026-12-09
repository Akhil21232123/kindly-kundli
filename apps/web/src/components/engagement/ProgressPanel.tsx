import { io } from "next/cache";
import { ELEMENTS, RARITY_ORDER } from "@/lib/engagement/archetype";
import { getCollection, realRarityShare } from "@/lib/engagement/archetypeStats";
import { COIN_PAISE } from "@/lib/engagement/coins";
import { BADGES, getProgress, syncDerivedBadges } from "@/lib/engagement/progress";
import ArchetypeCard from "./ArchetypeCard";

/** Level, XP bar, Graha Streak, Karma Coins, badges and the archetype card collection. Render inside <Suspense>. */
export default async function ProgressPanel({ anon }: { anon: string }) {
  await io();
  await syncDerivedBadges(anon);
  const [p, col] = await Promise.all([getProgress(anon), getCollection(anon)]);
  const real = col.mine ? await realRarityShare(col.mine.rarity) : null;
  const { level, streak } = p;
  const earned = new Set(p.badges);
  const bySet = ELEMENTS.map((e) => ({ e, cards: col.cards.filter((c) => c.set === e).sort((a, b) => RARITY_ORDER.indexOf(b.rarity) - RARITY_ORDER.indexOf(a.rarity)) }));

  return (
    <section className="space-y-4">
      <div className="card space-y-4 p-5">
        <div className="flex items-start justify-between">
          <div>
            <div className="text-xs uppercase tracking-widest text-cream/60">Level {level.index + 1}</div>
            <div className="font-display text-2xl font-extrabold">{level.name}</div>
          </div>
          <div className="text-right">
            <div className="font-display text-2xl font-extrabold text-haldi">🪙 {p.coins}</div>
            <div className="text-xs text-cream/60">Karma Coins · worth ₹{Math.floor((p.coins * COIN_PAISE) / 100)}</div>
          </div>
        </div>
        <div>
          <div className="h-3 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-gradient-to-r from-haldi to-coral" style={{ width: `${Math.round(level.progress * 100)}%` }} />
          </div>
          <div className="mt-1 flex justify-between text-xs text-cream/60">
            <span>{level.xp} XP</span>
            <span>{level.next ? `${level.nextAt! - level.xp} XP to ${level.next}` : "Max level. Absolute chaos."}</span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-2xl bg-white/5 p-3">
            <div className="font-display text-xl font-extrabold">🔥 {streak.current} day{streak.current === 1 ? "" : "s"}</div>
            <div className="text-xs text-cream/60">Graha Streak{streak.activeToday ? " · done today" : " · check in today"}</div>
          </div>
          <div className="rounded-2xl bg-white/5 p-3">
            <div className="font-display text-xl font-extrabold">{streak.freezeAvailable ? "🧊 1" : "🧊 0"}</div>
            <div className="text-xs text-cream/60">{streak.freezeAvailable ? "Streak freeze ready this week" : "Freeze used this week"}</div>
          </div>
        </div>
        <p className="text-xs text-cream/50">100 coins = ₹10 off a report (up to ₹20 per order).</p>
      </div>

      <div className="card p-5">
        <div className="mb-3 font-display text-lg font-extrabold">Badges <span className="text-sm font-normal text-cream/60">{earned.size}/{Object.keys(BADGES).length}</span></div>
        <div className="grid grid-cols-3 gap-2">
          {Object.entries(BADGES).map(([k, b]) => (
            <div key={k} title={b.how} className={`rounded-2xl p-2 text-center ${earned.has(k) ? "bg-white/10" : "bg-white/[.03] opacity-40 grayscale"}`}>
              <div className="text-2xl">{b.emoji}</div>
              <div className="text-[11px] font-bold leading-tight">{b.name}</div>
              <div className="text-[9px] leading-tight text-cream/55">{b.how}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="card space-y-4 p-5">
        <div className="font-display text-lg font-extrabold">Archetype cards <span className="text-sm font-normal text-cream/60">{col.cards.length} collected</span></div>
        {col.mine ? <ArchetypeCard a={col.mine} real={real} /> : (
          <p className="text-sm text-cream/70">Run a compatibility check (or enter your birth details on <a className="underline" href="/daily">/daily</a>) to reveal your archetype.</p>
        )}
        {bySet.map(({ e, cards }) => (
          <div key={e}>
            <div className="mb-2 text-xs font-bold uppercase tracking-widest text-cream/60">{e} set · {cards.length}</div>
            {cards.length ? (
              <div className="grid grid-cols-3 gap-2">{cards.map((c) => <ArchetypeCard key={c.key} a={c} small />)}</div>
            ) : <div className="rounded-2xl border border-dashed border-white/15 p-3 text-center text-xs text-cream/40">Check people with a {e} Sun to collect these</div>}
          </div>
        ))}
        <p className="text-[11px] text-cream/45">Cards come from your chart and the people you check. Rarity is the theoretical chance of the chart pattern, never a made-up stat.</p>
      </div>
    </section>
  );
}
