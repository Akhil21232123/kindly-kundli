import { io } from "next/cache";
import { Meter, Panel } from "@/components/extras/ui";
import { MAX_COIN_PAISE } from "@/lib/discounts";
import { ELEMENTS, RARITY_ORDER } from "@/lib/engagement/archetype";
import { getCollection, realRarityShare } from "@/lib/engagement/archetypeStats";
import { COIN_PAISE } from "@/lib/engagement/coins";
import { BADGES, getProgress, syncDerivedBadges } from "@/lib/engagement/progress";
import { rupees } from "@/lib/pricing";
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
    <section className="space-y-6">
      <Panel label={`Level ${String(level.index + 1).padStart(2, "0")}`} id={`${level.xp} XP`}>
        <div className="flex items-end justify-between gap-4">
          <p className="x-h2">{level.name}</p>
          <p className="text-right"><span className="x-mono text-[32px] leading-none">{p.coins}</span><span className="x-label block">Karma coins</span></p>
        </div>
        <div>
          <Meter value={Math.round(level.progress * 20)} n={20} scale={["0%", "50%", "100%"]} label="Level progress" />
          <p className="x-micro mt-2">{level.next ? `${level.nextAt! - level.xp} XP to ${level.next}` : "Max level. Absolute chaos."}</p>
        </div>
        <table className="x-table">
          <tbody>
            <tr><th scope="row">Graha streak</th><td className="num">{streak.current} day{streak.current === 1 ? "" : "s"} · {streak.activeToday ? "done today" : "check in today"}</td></tr>
            <tr><th scope="row">Streak freeze</th><td className="num">{streak.freezeAvailable ? "1 ready this week" : "Used this week"}</td></tr>
            <tr><th scope="row">Coins worth</th><td className="num">{rupees(Math.floor((p.coins * COIN_PAISE) / 100) * 100)}</td></tr>
            <tr><th scope="row">Rate</th><td className="num">100 = {rupees(100 * COIN_PAISE)} off · max {rupees(MAX_COIN_PAISE)}/order</td></tr>
          </tbody>
        </table>
      </Panel>

      <table className="x-table">
        <caption>TAB. — Badges · {earned.size}/{Object.keys(BADGES).length}</caption>
        <thead><tr><th>Badge</th><th className="max-[430px]:hidden">How</th><th className="num">Status</th></tr></thead>
        <tbody>
          {Object.entries(BADGES).map(([k, b]) => {
            const on = earned.has(k);
            return (
              <tr key={k}>
                <td className={on ? "" : "x-muted"}>{b.name}</td>
                <td className="x-muted max-[430px]:hidden">{b.how}</td>
                <td className="num">{on ? <b>EARNED</b> : <span className="x-muted">—</span>}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <section className="space-y-5">
        <p className="x-label">Archetype cards · {col.cards.length} collected</p>
        {col.mine ? <ArchetypeCard a={col.mine} real={real} /> : (
          <p className="x-body x-2">Run a compatibility check (or enter your birth details on <a className="x-link" href="/daily">Daily Kalesh</a>) to reveal your archetype.</p>
        )}
        {bySet.map(({ e, cards }) => (
          <div key={e}>
            <p className="x-label mb-2">{e} set · {cards.length}</p>
            {cards.length ? (
              <div className="grid grid-cols-3 gap-2">{cards.map((c) => <ArchetypeCard key={c.key} a={c} small />)}</div>
            ) : <p className="x-micro border border-dashed border-rule p-3">Check people with a {e} Sun to collect these</p>}
          </div>
        ))}
        <p className="x-notice">Cards come from your chart and the people you check. Rarity is the theoretical chance of the chart pattern, never a made-up stat.</p>
      </section>
    </section>
  );
}
