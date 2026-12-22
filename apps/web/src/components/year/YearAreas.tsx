/**
 * "Your year ahead, area by area" (server-safe). Open cards: what's possible, where you can succeed, the months and the why.
 * Locked cards get ONLY the title, strength, peak-month names and one true hook sentence (computed from the area's
 * strongest evidence, or the AI's wording of that same single fact) from the server: compose.ts never sends their
 * reading. The lines under the hook are empty placeholder bars of fixed widths, hidden from screen readers.
 */
import { Caption, Title } from "@/components/film";
import type { AreaCard, YearFree } from "@/lib/year/compose";
import { LockedSealButton } from "@/components/pay/LockedSeal";
import { PRICE_TEXT } from "@/lib/pricing";
import { ReadMore, splitFirst } from "@/components/ux/ReadMore";

const BARS = [[94, 81, 88, 57], [86, 92, 70], [90, 76, 84, 62], [83, 95, 66], [91, 72, 87, 49]];

export function Lock() {
  return <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true" className="ya-lockicon"><rect x="3" y="7" width="10" height="7" rx="1.2" fill="none" stroke="currentColor" strokeWidth="1.3" /><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" fill="none" stroke="currentColor" strokeWidth="1.3" /></svg>;
}

function Head({ a }: { a: AreaCard }) {
  return (
    <div className="ya-h">
      <div>
        <p className="ya-deva f-deva" lang="hi" aria-hidden="true">{a.deva}</p>
        <Title size="m" as="h3">{a.title}</Title>
      </div>
      <span className="ya-chip" data-s={a.strength}>{a.word}</span>
    </div>
  );
}

function Peaks({ a }: { a: AreaCard }) {
  return (
    <p className="ya-peaks">
      <span className="f-cap">Peak months</span>
      {a.peaks.length ? a.peaks.map((m) => <b key={m}>{m.slice(0, 3)}</b>) : <i>Steady all year, no single peak</i>}
    </p>
  );
}

export function AreaOpen({ a }: { a: AreaCard }) {
  const [lead, rest] = splitFirst(a.possible);
  return (
    <article className="ya" data-open>
      <Head a={a} />
      <p>{lead}</p>
      <Peaks a={a} />
      <ReadMore>
        {rest && <p>{rest}</p>}
        {a.travel && <p className="ya-travel"><span className="ya-chip" data-s="travel">{a.travel.word}</span>{a.travel.line}</p>}
        <div className="ya-block"><Caption tone="bright">Where you can succeed</Caption><p>{a.succeed}</p></div>
        {!!a.hard?.length && <p className="ya-peaks ya-peaks--hard"><span className="f-cap">Go slow</span>{a.hard.map((m) => <b key={m}>{m.slice(0, 3)}</b>)}</p>}
        <p className="ya-about">{a.about}</p>
        {(!!a.evidence?.length || !!a.natal?.length) && (
          <details className="ya-why">
            <summary>Why: the planets behind this</summary>
            <ul className="yv-facts">
              {a.evidence!.map((e) => <li key={e}>{e}</li>)}
              {a.travel?.evidence.map((e) => <li key={e}>{e}</li>)}
              {a.natal!.map((e) => <li key={e}>{e}</li>)}
            </ul>
          </details>
        )}
      </ReadMore>
    </article>
  );
}

export function AreaLocked({ a, i }: { a: AreaCard; i: number }) {
  const bars = BARS[i % BARS.length];
  return (
    <article className="ya" data-locked>
      <Head a={a} />
      <p className="ya-about">{a.about}</p>
      {a.hook && <p className="ya-hook">{a.hook}</p>}
      <div className="ya-bars" aria-hidden="true">{bars.map((w, k) => <span key={k} style={{ width: `${w}%` }} />)}</div>
      <Peaks a={a} />
      <LockedSealButton module="year" sku="year_detail" section={`area_${a.key}`} price={PRICE_TEXT.year} className="ya-lockline"
        label={`Unlock ${a.title} in full for ${PRICE_TEXT.year}`}><Lock /><span>The rest of {a.title.toLowerCase()} is in the full year · <b>{PRICE_TEXT.year}</b></span></LockedSealButton>
    </article>
  );
}

export function YearAreas({ c, note }: { c: YearFree; note?: string }) {
  if (!c.areas?.length) return null;
  const open = c.areas.filter((a) => a.open).length;
  return (
    <section className="yv-sec ya-sec" aria-labelledby="ya-t">
      <Caption tone="bright"><span id="ya-t">Your year ahead, area by area</span></Caption>
      <ul className="ya-grid" aria-label="Strength of each life area in the year ahead">
        {c.areas.map((a) => <li key={a.key} data-s={a.strength}><span>{a.title}</span><b>{a.word}</b></li>)}
      </ul>
      {(!!note || !!c.lockedAreas) && <p className="f-cap">{note ?? `${open} areas are open below. The other ${c.lockedAreas} open with the full report.`}</p>}
      {[...c.areas.filter((a) => a.open), ...c.areas.filter((a) => !a.open)].map((a, i) => (a.open ? <AreaOpen key={a.key} a={a} /> : <AreaLocked key={a.key} a={a} i={i} />))}
    </section>
  );
}
