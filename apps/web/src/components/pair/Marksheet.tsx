/**
 * The Guna Marksheet (paid; docs/design-v4.md §4.8): 8 kootas as 8 subjects (marks out of max + a remark), total out
 * of 36, Mangal Dosh with cancellations, Nadi / Bhakoot explained plainly, then the report: fights, red flags,
 * survival tips and the next 12 months from both people's dasha periods. Marks from the engine; words from the writer
 * (AI rewrite of computed facts, or the rule-based bank). Server-safe.
 */
import { Caption, Title } from "@/components/film";
import type { FreeResult, Marksheet as Sheet } from "@/lib/check-view";
import type { Report } from "@/lib/writer/report";
import { Guna } from "@/components/pay/EclipseReveal";
import { Fold, ReadMore } from "@/components/ux/ReadMore";

type Para = Report["sections"][number]["paragraphs"][number];

/** "… Rule: whole-sign house overlay." → the plain sentence, and the rule kept for the "Why" fold. */
const RULE = /\s*Rule:\s*([^.]*)\.?/g;
const clean = (t: string) => t.replace(RULE, "").trim();
const rules = (t: string) => [...t.matchAll(RULE)].map((m) => m[1].trim()).filter(Boolean);

/** Two paragraphs on show; the rest, and the computed evidence behind every line, behind "Read more". */
function Paras({ items, show = 2 }: { items: Para[]; show?: number }) {
  const why = items.flatMap((p) => [...rules(p.text), ...p.chips]);
  const rest = items.slice(show);
  return (
    <div className="ms-paras">
      {items.slice(0, show).map((p, i) => <div key={i} className="ms-para"><p>{clean(p.text)}</p></div>)}
      {(rest.length > 0 || why.length > 0) && (
        <ReadMore label={rest.length ? "Read more" : "Why"}>
          {rest.map((p, i) => <div key={i} className="ms-para"><p>{clean(p.text)}</p></div>)}
          {why.length > 0 && <p className="ms-chips">{why.join(" · ")}</p>}
        </ReadMore>
      )}
    </div>
  );
}

function Block({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section className="ms-block" aria-labelledby={`ms-${id}`}>
      <Caption as="h3"><span id={`ms-${id}`}>{title}</span></Caption>
      {children}
    </section>
  );
}

export function Marksheet({ r, report, sheet }: { r: FreeResult; report: Report; sheet: Sheet }) {
  const [a, b] = r.people;
  const sec = (id: string) => report.sections.find((s) => s.id === id)?.paragraphs ?? [];
  const mg = sheet.mangal;
  return (
    <article className="ms" aria-labelledby="ms-h">
      <header className="ms-head">
        <Caption tone="bright">Guna Marksheet · No. {r.id.toUpperCase()}</Caption>
        <Title as="h2" size="m"><span id="ms-h">{a.label} <em>×</em> {b.label}</span></Title>
        <Caption>Kundli Milan · Drik Ganita maths · Lahiri ayanamsa</Caption>
      </header>

      <ol className="ms-table">
        {sheet.subjects.map((s) => (
          <li key={s.id} className={`ms-row ms-row--${s.band}`}>
            <div className="ms-row__top">
              <div>
                <p className="ms-subj">{s.subject}</p>
                <p className="ms-sk">{s.sanskrit}{s.detail ? ` · ${s.detail}` : ""}</p>
              </div>
              <p className="ms-marks"><b><Guna n={s.score} /></b>/{s.max}</p>
            </div>
            <div className="ms-bar" aria-hidden="true"><span style={{ width: `${(s.score / s.max) * 100}%` }} /></div>
            <p className="ms-remark">{s.remark}</p>
          </li>
        ))}
      </ol>

      <div className="ms-total">
        <div className="ms-row__top">
          <p className="ms-subj">Total</p>
          <p className="ms-marks ms-marks--total"><b><Guna n={sheet.total} /></b>/36</p>
        </div>
        <p className="ms-remark ms-remark--total">{sheet.result}</p>
        {sheet.uncertain && <p className="ms-plain">One birth time is missing, so a mark or two could shift.</p>}
      </div>

      {report.verdict && (
        <div className="ms-verdict">
          <Caption>Verdict</Caption>
          <p className="ms-verdict__text">{report.verdict}</p>
        </div>
      )}

      <Fold title="What each koota checks">
        <dl className="ms-what">
          {sheet.subjects.map((s) => <div key={s.id}><dt>{s.subject} <span>({s.sanskrit})</span></dt><dd>{s.plain}</dd></div>)}
        </dl>
      </Fold>

      <Fold title="Doshas" hint={[mg.people.some((p) => p.effective) ? "Mangal" : null, ...sheet.doshas.filter((d) => d.present && !d.cancelled).map((d) => (d.id === "nadi" ? "Nadi" : "Bhakoot"))].filter(Boolean).join(", ") || "none active"}>
        <div className="ms-dosha">
          <p className="ms-dosha__h">Mangal Dosh</p>
          <ul className="ms-dl">
            {mg.people.map((p) => (
              <li key={p.key}>
                <span>{p.label}</span>
                <span>{!p.flag ? "Not Manglik" : p.effective ? "Manglik" : "Manglik, cancelled"}</span>
                {p.flag && p.cancellations.length > 0 && <small>Cancelled because {p.cancellations.join("; ")}.</small>}
              </li>
            ))}
          </ul>
          {mg.mutual && <p className="ms-plain">Both charts are Manglik, so classically they cancel each other out.</p>}
          <p className="ms-plain">{mg.plain}</p>
        </div>
        {sheet.doshas.map((d) => (
          <div key={d.id} className="ms-dosha">
            <p className="ms-dosha__h">{d.id === "nadi" ? "Nadi dosha" : "Bhakoot dosha"}: {d.present ? (d.cancelled ? "present, cancelled" : "present") : "none"}</p>
            {d.present ? (
              <>
                <p className="ms-plain">{d.plain}</p>
                <p className="ms-plain">{d.cancelled ? `Cancelled: ${d.reason ?? "a classical exception applies"}.` : "No classical cancellation applies. It stays a traditional flag, not a verdict."}</p>
              </>
            ) : <p className="ms-plain">{d.id === "nadi" ? "Your birth nakshatras fall in different Nadis." : "Your Chandra rashis sit at a favourable distance."} Nothing to explain here.</p>}
          </div>
        ))}
      </Fold>

      {sec("chemistry").length > 0 && <Block id="chem" title="Chemistry"><Paras items={sec("chemistry")} /></Block>}
      {sec("communication").length > 0 && <Block id="comm" title="Communication"><Paras items={sec("communication")} /></Block>}
      {sec("fights").length > 0 && <Block id="fights" title="Fights"><Paras items={sec("fights")} /></Block>}
      {report.redFlags.length > 0 && <Block id="flags" title="Red flags + fixes"><Paras items={report.redFlags} /></Block>}
      {sec("survival_tips").length > 0 && <Block id="tips" title="Survival tips"><Paras items={sec("survival_tips")} /></Block>}
      {sec("money").length > 0 && <Block id="money" title="Plans together"><Paras items={sec("money")} /></Block>}

      <Block id="next" title="The next 12 months">
        {sheet.timeline.length > 0 && (
          <ol className="ms-time">
            {sheet.timeline.map((t, i) => (
              <li key={i} className={`ms-time__row ms-time__row--${t.who}`}>
                <span className="ms-time__date">{t.label}{t.approximate ? " ≈" : ""}</span>
                <span>{t.text}</span>
              </li>
            ))}
          </ol>
        )}
        <Paras items={sec("next_12_months")} show={0} />
        {sheet.timeline.some((t) => t.approximate) && <p className="ms-plain">≈ approximate: birth time unknown.</p>}
      </Block>

    </article>
  );
}
