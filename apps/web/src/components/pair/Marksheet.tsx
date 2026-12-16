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

type Para = Report["sections"][number]["paragraphs"][number];

function Paras({ items }: { items: Para[] }) {
  return (
    <div className="ms-paras">
      {items.map((p, i) => (
        <div key={i} className="ms-para">
          <p>{p.text}</p>
          {p.chips.length > 0 && <p className="ms-chips">{p.chips.join(" · ")}</p>}
        </div>
      ))}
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
            <p className="ms-plain">{s.plain}</p>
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

      <Block id="dosha" title="Doshas, explained plainly">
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
      </Block>

      {!report.ai && <p className="ms-plain ms-source">The sections below list the computed contacts, kootas and dasha periods behind your score, each with the classical rule it rests on.</p>}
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
        <Paras items={sec("next_12_months")} />
        {sheet.timeline.some((t) => t.approximate) && <p className="ms-plain">≈ approximate: birth time unknown.</p>}
      </Block>

      {report.verdict && (
        <div className="ms-verdict">
          <Caption>Verdict</Caption>
          <p className="ms-verdict__text">{report.verdict}</p>
        </div>
      )}
    </article>
  );
}
