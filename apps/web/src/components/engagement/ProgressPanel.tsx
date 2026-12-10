import { io } from "next/cache";
import { Card, Icon, type IconName } from "@/components/ds";
import { MAX_COIN_PAISE } from "@/lib/discounts";
import { ELEMENTS, RARITY_ORDER } from "@/lib/engagement/archetype";
import { getCollection, realRarityShare } from "@/lib/engagement/archetypeStats";
import { COIN_PAISE } from "@/lib/engagement/coins";
import { BADGES, getProgress, syncDerivedBadges } from "@/lib/engagement/progress";
import { rupees } from "@/lib/pricing";
import ArchetypeCard from "./ArchetypeCard";

/** Badge → line icon (lib BADGES carries emoji; icons only in the UI). */
const BADGE_ICON: Record<string, IconName> = {
  first_kalesh: "partner", ex_slayer: "ex", squad_starter: "bestie", roast_master: "flame", streak_3: "moon", streak_7: "star",
  streak_30: "sun", first_quest: "score", peace_pandit: "lifebuoy", main_character: "share",
};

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
    <section className="space-y-5">
      <Card className="space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="t-kicker" style={{ color: "var(--text-secondary)" }}>Level <span className="t-mono-inline">{level.index + 1}</span></p>
            <p className="t-h3 mt-1">{level.name}</p>
          </div>
          <div className="text-right">
            <p className="t-mono text-2xl font-bold text-gold-400">{p.coins}</p>
            <p className="t-micro text-muted">Karma Coins · worth {rupees(Math.floor((p.coins * COIN_PAISE) / 100) * 100)}</p>
          </div>
        </div>
        <div>
          <div className="h-3 overflow-hidden rounded-pill bg-surface-3" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(level.progress * 100)} aria-label="Level progress">
            <div className="h-full rounded-pill bg-nebula-500" style={{ width: `${Math.round(level.progress * 100)}%` }} />
          </div>
          <div className="t-micro mt-2 flex justify-between text-muted">
            <span><span className="t-mono-inline">{level.xp}</span> XP</span>
            <span>{level.next ? <><span className="t-mono-inline">{level.nextAt! - level.xp}</span> XP to {level.next}</> : "Max level. Absolute chaos."}</span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-sm border border-subtle bg-surface-1 p-4">
            <p className="t-h4 flex items-center gap-2"><Icon name="flame" size={18} className="text-saffron-500" /><span className="t-mono-inline">{streak.current}</span> day{streak.current === 1 ? "" : "s"}</p>
            <p className="t-micro mt-1 text-muted">Graha Streak{streak.activeToday ? " · done today" : " · check in today"}</p>
          </div>
          <div className="rounded-sm border border-subtle bg-surface-1 p-4">
            <p className="t-h4 flex items-center gap-2"><Icon name="shield" size={18} className="text-info-400" /><span className="t-mono-inline">{streak.freezeAvailable ? 1 : 0}</span></p>
            <p className="t-micro mt-1 text-muted">{streak.freezeAvailable ? "Streak freeze ready this week" : "Freeze used this week"}</p>
          </div>
        </div>
        <p className="t-micro text-muted">
          100 coins = {rupees(100 * COIN_PAISE)} off a report (up to {rupees(MAX_COIN_PAISE)} per order).
        </p>
      </Card>

      <Card>
        <h3 className="t-h4 mb-4">Badges <span className="t-micro font-normal text-muted"><span className="t-mono-inline">{earned.size}/{Object.keys(BADGES).length}</span></span></h3>
        <ul className="grid grid-cols-3 gap-2 desk:grid-cols-5">
          {Object.entries(BADGES).map(([k, b]) => {
            const on = earned.has(k);
            return (
              <li key={k} title={b.how} className={`flex min-h-24 flex-col items-center justify-start gap-1 rounded-sm border p-2 text-center ${on ? "border-gold-400/50 bg-surface-3" : "border-subtle bg-surface-1 opacity-50"}`}>
                <Icon name={BADGE_ICON[k] ?? "star"} size={22} className={on ? "text-gold-400" : "text-muted"} />
                <span className="text-[12px] font-bold leading-tight">{b.name}</span>
                <span className="text-[10px] leading-tight text-muted">{b.how}</span>
                {!on && <span className="sr-only">Not earned yet</span>}
              </li>
            );
          })}
        </ul>
      </Card>

      <Card className="space-y-5">
        <h3 className="t-h4">Archetype cards <span className="t-micro font-normal text-muted"><span className="t-mono-inline">{col.cards.length}</span> collected</span></h3>
        {col.mine ? <ArchetypeCard a={col.mine} real={real} /> : (
          <p className="t-body text-secondary">Run a compatibility check (or enter your birth details on <a className="text-nebula-400 underline" href="/daily">Daily Kalesh</a>) to reveal your archetype.</p>
        )}
        {bySet.map(({ e, cards }) => (
          <div key={e}>
            <p className="t-kicker mb-2" style={{ color: "var(--text-secondary)" }}>{e} set · <span className="t-mono-inline">{cards.length}</span></p>
            {cards.length ? (
              <div className="grid grid-cols-3 gap-2">{cards.map((c) => <ArchetypeCard key={c.key} a={c} small />)}</div>
            ) : <div className="t-micro rounded-sm border border-dashed border-border-default p-3 text-center text-muted">Check people with a {e} Sun to collect these</div>}
          </div>
        ))}
        <p className="t-legal text-muted">Cards come from your chart and the people you check. Rarity is the theoretical chance of the chart pattern, never a made-up stat.</p>
      </Card>
    </section>
  );
}
