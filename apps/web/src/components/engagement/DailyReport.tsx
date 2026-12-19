/**
 * Daily Kalesh paid "Full day report". The structure is always the engine's computed day (panchang, every
 * choghadiya window, Rahu Kaal / Yamaganda / Gulika / Abhijit / Bhadra, do / avoid from the tithi class, nakshatra
 * nature and vara, people by Chandra rashi and nakshatra, the vara lord's remedy kit). When the AI copy is ready its
 * words sit on top of the same structure (lib/writer/daily-report.ts); a section the AI did not deliver shows its
 * computed facts. Nothing here is pre-written or random.
 */
import type { ReactNode } from "react";
import { at, hm, ORD, span, type Chog, type DayReport } from "@/lib/engagement/day";
import type { Forecast } from "@/lib/engagement/forecast";
import { indianText } from "@/lib/indian";
import type { DailyReportCopy, Item } from "@/lib/writer/daily-report";
import { Fold, ReadMore } from "@/components/ux/ReadMore";

const G = (s: string) => indianText(s);
const QUAL: Record<Chog["quality"], string> = { best: "Best", good: "Good", fine: "Travel", avoid: "Avoid" };

function Sec({ id, title, children, ai }: { id: string; title: string; children: ReactNode; ai?: boolean }) {
  return (
    <section className="dr-sec" aria-labelledby={`dr-${id}`}>
      <h3 id={`dr-${id}`} className="dr-h">{title}{ai === false && <small className="dr-wait">writing…</small>}</h3>
      {children}
    </section>
  );
}
/** A secondary section folded behind its title (owner, 19 Dec: the full day was a wall of text). */
function FSec({ id, title, children, ai }: { id: string; title: string; children: ReactNode; ai?: boolean }) {
  return <Fold id={`dr-${id}`} title={<>{title}{ai === false && <small className="dr-wait">writing…</small>}</>}>{children}</Fold>;
}
/** First 4 items on show, the rest behind "Read more". */
function Short({ items, cls }: { items: ReactNode[]; cls: string }) {
  return (
    <>
      <ul className={cls}>{items.slice(0, 4)}</ul>
      {items.length > 4 && <ReadMore label={`${items.length - 4} more`}><ul className={cls}>{items.slice(4)}</ul></ReadMore>}
    </>
  );
}
const P = ({ it }: { it?: Item }) => (it ? <p className="dr-p">{it.text}</p> : null);
function KV({ rows }: { rows: [string, ReactNode][] }) {
  return <dl className="dr-kv">{rows.filter(([, v]) => v).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
}

export function DailyReport({ d, f, copy, pending = false }: { d: DayReport; f: Forecast; copy: DailyReportCopy | null; pending?: boolean }) {
  const c = copy ?? {};
  const me = d.personal;
  const t = d.tithi, n = d.nakshatra;
  const lines = new Map((c.hours ?? []).map((h) => [h.slot, h.text]));
  const wait = (k: keyof DailyReportCopy) => (pending && !c[k] ? false : undefined);
  const bh = d.bhadra.filter((b) => !b.starts_next_day);

  const doList: [string, string][] = [
    [`${t.name} (${t.class} tithi)`, t.good_for.join(", ")],
    [`${n.name} (${n.label})`, n.good_for.join(", ")],
    [`${d.vara.name} (${G(d.vara.lord)})`, d.vara.focus],
    ...(d.best_window ? [[`${d.best_window.name} choghadiya`, `start the important thing at ${span(d.best_window)}`] as [string, string]] : []),
    ...(d.abhijit.valid ? [["Abhijit Muhurta", `the strong midday window for important starts, ${span(d.abhijit)}`] as [string, string]] : []),
  ];
  const avoidList: [string, string][] = [
    ["Rahu Kaal", `no new starts ${span(d.kaal.rahu_kaal)}`],
    ["Yamaganda", `keep ${span(d.kaal.yamaganda)} for routine work`],
    ["Gulika Kaal", `${span(d.kaal.gulika)}: start only what you want more of`],
    ...bh.map((b) => ["Bhadra (Vishti karana)", `no new starts ${span(b)}${b.next_day ? " (into the night)" : ""}`] as [string, string]),
    [`${t.name} (${t.class} tithi)`, t.avoid.join(", ")],
    [`${n.name} (${n.label})`, n.avoid.join(", ")],
    ...(d.yoga.inauspicious ? [[`${d.yoga.name} yoga`, `traditionally avoided for new starts${d.yoga.ends ? ` until ${at(d.yoga.ends)}` : ""}`] as [string, string]] : []),
    ["Disha Shool", `don't set out ${d.disha_shool.direction.toLowerCase()}; if you must, ${d.disha_shool.remedy} first`],
    ...(me?.chandrashtama.today ? [["Chandrashtama", `fresh arguments and big asks${me.chandrashtama.ends ? ` until ${at(me.chandrashtama.ends)}` : me.chandrashtama.starts ? ` from ${at(me.chandrashtama.starts)}` : ""}`] as [string, string]] : []),
  ];

  const row = (x: Chog, slot: string) => (
    <li key={slot} className="dr-slot" data-q={x.quality}>
      <span className="dr-slot__t">{span(x)}{x.next_day && x.starts_next_day ? " ·" : ""}</span>
      <span className="dr-slot__n">{x.name}<i>{QUAL[x.quality]}</i></span>
      <p>{lines.get(slot) ?? x.use}{x.overlaps?.length ? <em> Overlaps {x.overlaps.join(", ")}.</em> : null}</p>
    </li>
  );
  const pe = d.people.by_rashi;
  const pn = d.people.by_nakshatra;
  // without the AI words (off, failed or partial) each life area still gets its computed facts, never an empty promise
  const cb = me ? `${ORD(me.chandra_bala.house)} from your ${me.moon_rashi} Chandra: ${me.chandra_bala.quality === "chandrashtama" ? "Chandrashtama" : me.chandra_bala.quality}` : null;
  const labh = d.choghadiya.day.filter((x) => x.name === "Labh" && !x.overlaps?.length).map(span).join(", ");
  const keepFree = [`Rahu Kaal ${span(d.kaal.rahu_kaal)}`, `Yamaganda ${span(d.kaal.yamaganda)}`, ...bh.map((b) => `Bhadra (Vishti karana) ${span(b)}`)].join(", ");
  const areaFacts: Record<"work" | "love" | "money" | "mood", [string, ReactNode][]> = {
    work: [
      ["Weekday", `${d.vara.name} (${G(d.vara.lord)}) favours ${d.vara.focus}`],
      ["Tithi", `${t.name} (${t.class} tithi): ${t.good_for.join(", ")}`],
      ["Clean windows", d.good_windows.map((w) => `${w.name} ${span(w)}`).join(", ") || null],
      ["Keep free", keepFree],
    ],
    love: [
      ["Nakshatra", `${n.name} (${n.label}): ${n.good_for.join(", ")}; avoid ${n.avoid.join(", ")}`],
      ["Go easy on", `${pe[0].chandrashtama} Chandra (their Chandrashtama)`],
      ["Warmest today", `${pe[0].allies} Chandra (Chandra in their 11th)`],
      ["Chandrashtama", me?.chandrashtama.today ? "yours today: keep replies short and skip fresh arguments" : null],
    ],
    money: [
      ["Labh choghadiya", labh ? `${labh}: work, trade, deals` : null],
      ["No signing or big payments", keepFree],
      ["Tithi says avoid", `${t.avoid.join(", ")} (${t.class} tithi)`],
    ],
    mood: [
      ["Chandra Bala (Chandra's support)", cb],
      ["Tara Bala", me?.tara_bala ? `${me.tara_bala.tara} (${me.tara_bala.meaning})` : null],
      ["Paksha (half of the lunar month)", t.paksha === "Shukla" ? "Shukla: Chandra waxing, better for starting and growing things" : "Krishna: Chandra waning, better for finishing, clearing and reviewing"],
    ],
  };

  return (
    <div className="dr" id="full-report">
      <div className="dr-two">
        <Sec id="do" title="Do today" ai={wait("do")}>
          <Short cls="dr-list dr-list--do" items={c.do ? c.do.map((x) => <li key={x.text}>{x.text}</li>) : doList.map(([k, v]) => <li key={k + v}><b>{k}:</b> {v}</li>)} />
        </Sec>
        <Sec id="avoid" title="Avoid today" ai={wait("avoid")}>
          <Short cls="dr-list dr-list--avoid" items={c.avoid ? c.avoid.map((x) => <li key={x.text}>{x.text}</li>) : avoidList.map(([k, v]) => <li key={k + v}><b>{k}:</b> {v}</li>)} />
        </Sec>
      </div>
      <Sec id="hours" title="Hour by hour" ai={wait("hours")}>
        <p className="dr-note">Sunrise {hm(d.sunrise)} · sunset {hm(d.sunset)} · {d.city.name}</p>
        <ol className="dr-slots">{d.choghadiya.day.map((x, i) => row(x, `D${i + 1}`))}</ol>
        <details className="dr-night"><summary>Evening and night</summary>
          <ol className="dr-slots">{d.choghadiya.night.map((x, i) => row(x, `N${i + 1}`))}</ol>
        </details>
        <ReadMore label="Rahu Kaal and other windows"><KV rows={[
          ["Rahu Kaal", span(d.kaal.rahu_kaal)], ["Yamaganda", span(d.kaal.yamaganda)], ["Gulika Kaal", span(d.kaal.gulika)],
          ["Abhijit Muhurta", d.abhijit.valid ? span(d.abhijit) : `not used on Budhavara`],
          ["Bhadra", bh.length ? bh.map((b) => `${span(b)}${b.next_day ? " (into the night)" : ""}`).join(", ") : "none before midnight"],
        ]} /></ReadMore>
      </Sec>
      <h3 className="dr-h dr-more-h">More about your day</h3>
      <div className="dr-folds">
      <FSec id="overview" title="Overview of the day" ai={wait("overview")}>
        <P it={c.overview} />
        <KV rows={[
          ["Vara", `${d.vara.name}, ruled by ${G(d.vara.lord)} (${d.vara.nature})`],
          ["Tithi", `${t.paksha} ${t.name}, ${t.class} (“${t.meaning}”)${t.ends ? ` until ${at(t.ends)}, then ${t.next?.name}` : ""}`],
          ["Nakshatra", `${n.name} pada ${n.pada}, ${n.label}${n.ends && n.next ? ` until ${at(n.ends)}, then ${n.next.name} (${n.next.label})` : ""}`],
          ["Yoga", `${d.yoga.name}${d.yoga.inauspicious ? " (inauspicious)" : ""}${d.yoga.ends && d.yoga.next ? ` until ${at(d.yoga.ends)}, then ${d.yoga.next.name}` : ""}`],
          ["Karana", `${d.karana.name}${d.karana.vishti ? " (Bhadra)" : ""}`],
          ["Chandra", d.moon_sign.next && d.moon_sign.changes ? `${d.moon_sign.rashi} until ${at(d.moon_sign.changes)}, then ${d.moon_sign.next.rashi}` : `${d.moon_sign.rashi} all day`],
          ["Chandra Bala (Chandra's support)", me ? `${ORD(me.chandra_bala.house)} from your ${me.moon_rashi} Chandra: ${me.chandra_bala.quality === "chandrashtama" ? "Chandrashtama" : me.chandra_bala.quality}${me.chandra_bala_later ? `; from ${at(me.chandra_bala_later.from)}, ${ORD(me.chandra_bala_later.house)} (${me.chandra_bala_later.quality})` : ""}` : null],
          ["Tara Bala", me?.tara_bala ? `${me.tara_bala.tara} (${me.tara_bala.meaning})${me.tara_bala_later ? `; from ${at(me.tara_bala_later.from)}, ${me.tara_bala_later.tara}` : ""}` : null],
          ["Slow grahas", f.factors.filter((x) => ["sadesati", "ashtama_shani", "kantaka", "jupiter", "mars", "nodes"].includes(x.key)).map((x) => G(x.label)).join(" · ") || null],
        ]} />
      </FSec>

      <FSec id="people" title="People: who to avoid, who to seek" ai={wait("people")}>
        <P it={c.people} />
        {pe.map((p, i) => (
          <KV key={i} rows={[
            ...(p.from ? [["From", `${at(p.from)} (Chandra in ${p.moon_rashi})`] as [string, ReactNode]] : []),
            ["Go easy on", `${p.chandrashtama} Chandra (their Chandrashtama)`],
            ["Ask for help", `${p.allies} Chandra (Chandra in their 11th)`],
            ["Easy today", p.easy.join(", ")],
            ["Heavier today", p.weak.join(", ")],
          ]} />
        ))}
        <KV rows={[
          ["Tense birth stars", `${pn.tense.Naidhana.join(", ")} (Naidhana) · ${pn.tense.Vipat.join(", ")} (Vipat) · ${pn.tense.Pratyari.join(", ")} (Pratyari)`],
          ["Best birth stars", `${pn.supportive["Parama Mitra"].join(", ")} (Parama Mitra) · ${pn.supportive.Mitra.join(", ")} (Mitra)`],
        ]} />
      </FSec>

      {(["work", "love", "money", "mood"] as const).map((k) => (
        <FSec key={k} id={k} ai={wait(k)} title={{ work: "Work and study", love: "Love and friends", money: "Money habits", mood: "Mood and energy" }[k]}>
          {c[k] ? <P it={c[k]} /> : pending ? <p className="dr-note">Being written from the facts above. It appears here in a moment.</p> : <KV rows={areaFacts[k]} />}
        </FSec>
      ))}

      <FSec id="remedy" title="Remedy of the day" ai={wait("remedy")}>
        <P it={c.remedy} />
        <KV rows={[
          ["Colour", <span key="c" className="dr-swatch"><i style={{ background: d.vara.hex }} aria-hidden="true" />{d.vara.colour} ({G(d.vara.lord)}, lord of {d.vara.name})</span>],
          ["Mantra", `${d.vara.mantra}, 108 times or a few calm minutes`],
          ["Daana", d.vara.daana],
          ["Disha Shool", `${d.disha_shool.direction} (folk remedy: ${d.disha_shool.remedy}); free: ${d.disha_shool.free.join(", ")}`],
        ]} />
      </FSec>
      </div>
    </div>
  );
}
