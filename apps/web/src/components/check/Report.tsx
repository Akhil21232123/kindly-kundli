"use client";
/**
 * Paid report, rendered in place and typeset like a technical report (design v3 §8, PRD 01 §5.6, PRD 02 §5.4):
 * numbered § sections whose rules draw in as they enter, TAB. 02 Ashtakoota as a real table with thin ink bar lines
 * and mono figures, findings numbered F-nn (continuing the free result's F-01/F-02) with mono evidence, red flags as
 * a ranked table, "The next 12 months" as a ruled timeline, the verdict on an ink panel, a 2px reading-progress rule.
 * Single tier: person A's own-chart deep dive with their chart. The score itself unseals in the cover's FIG. 01.
 */
import { useEffect, useRef, type ReactNode } from "react";
import { Button } from "@/components/ds";
import { ComputeLog } from "@/components/instrument";
import { Charts, Disclaimer, EvidenceChips, Sec, useOnceVisible } from "./ResultParts";
import type { FreeResult, ReportReady } from "./lib";

type Kootas = NonNullable<ReportReady["score"]>["kootas"];

function KootaTable({ kootas, guna, max }: { kootas: Kootas; guna: number; max: number }) {
  const [ref, inView] = useOnceVisible<HTMLTableElement>(0.3);
  return (
    <table ref={ref} className={`ck-table ck-kootas${inView ? " is-in" : ""}`}>
      <caption className="sr-only">Ashtakoota: the eight kootas and their scores</caption>
      <thead>
        <tr><th scope="col" className="idx">№</th><th scope="col">Koota</th><th scope="col">Share</th><th scope="col" className="num">Pts</th><th scope="col" className="num">Max</th></tr>
      </thead>
      <tbody>
        {kootas.map((k, i) => {
          const v = k.max ? k.score / k.max : 0;
          const low = v < 0.34;
          return (
            <tr key={k.id}>
              <td className="idx muted">{String(i + 1).padStart(2, "0")}</td>
              <td>{k.title}<span className="line">{k.line}</span></td>
              <td className="bar">
                <div className="ck-kbar" role="meter" aria-label={k.title} aria-valuemin={0} aria-valuemax={k.max} aria-valuenow={k.score}>
                  <i style={{ ["--v" as string]: String(v), transitionDelay: `${i * 70}ms` }} /><b style={{ right: 0 }} />
                </div>
              </td>
              <td className={`num${low ? " low" : ""}`}>{k.score}</td>
              <td className="num muted">{k.max}</td>
            </tr>
          );
        })}
      </tbody>
      <tfoot>
        <tr><td className="idx" /><td>Guna Milan total</td><td /><td className="num">{guna}</td><td className="num">{max}</td></tr>
      </tfoot>
    </table>
  );
}

const stripNum = (t: string) => t.replace(/^\s*\d+[.)]\s*/, "");
const pad = (n: number) => String(n).padStart(2, "0");
const DATE_RE = /(\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* (\d{4})/;

export function ReadingBar({ target }: { target: React.RefObject<HTMLElement | null> }) {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const update = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const el = target.current, b = bar.current;
        if (!el || !b) return;
        const h = document.querySelector(".ds-header__bar")?.getBoundingClientRect().bottom ?? 56;
        const r = el.getBoundingClientRect();
        const total = Math.max(1, r.height - (window.innerHeight - h));
        const p = Math.min(1, Math.max(0, (h - r.top) / total));
        b.style.top = `${Math.round(h)}px`;
        b.style.setProperty("--p", p.toFixed(4));
      });
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("scroll", update); window.removeEventListener("resize", update); };
  }, [target]);
  return <div ref={bar} className="ck-readbar" aria-hidden="true"><i /></div>;
}

export function ReportView({ r, report, desktop, onStory, onSkip, startAt = 3, children }: {
  r: FreeResult;
  report: ReportReady | null;
  desktop: boolean;
  onStory: () => void;
  onSkip: () => void;
  /** first finding number (the free result shows F-01..F-nn) */
  startAt?: number;
  children?: ReactNode;
}) {
  const containerRef = useRef<HTMLElement>(null);
  const single = report ? report.tier === "single" : false;
  const names = single ? r.people[0].label : `${r.people[0].label} × ${r.people[1].label}`;
  let f = startAt; // running finding number
  let secNo = 0;

  return (
    <section ref={containerRef} id="report" aria-labelledby="report-h" onClick={onSkip}>
      <ReadingBar target={containerRef} />
      <div className="ck-sec ck-rhead">
        <div className="ck-strip">
          <span>§ 04 — {single ? "Single Scan · own chart" : report?.tier === "squad" ? "Squad report" : "Full report"}</span>
          <span>Report № {r.id.toUpperCase()}</span>
        </div>
        <div className="ck-rhead__body">
          <h2 id="report-h" tabIndex={-1} className="ck-title" style={{ margin: 0 }}>{names}, in full.</h2>
          {report && (
            <p className="ck-geo">
              {report.sections.filter((s) => s.paragraphs.length).length} sections · {report.sections.reduce((n, s) => n + s.paragraphs.length, 0)} findings
              {report.score ? ` · Guna ${report.score.guna}/${report.score.gunaMax}` : ""}{report.ai ? " · copy: AI from computed facts" : " · copy: rules"}
            </p>
          )}
          {report?.timeUnknown && <p className="ck-warn">⚠ Time unknown — lagna facts skipped; score may shift ±2</p>}
          {report && report.story.length > 0 && (
            <div><Button variant="secondary" iconLeft="story" onClick={(e) => { e.stopPropagation(); onStory(); }}>Play story mode</Button></div>
          )}
        </div>
      </div>

      {children}

      {!report ? (
        <div className="ck-sec" aria-busy="true" aria-label="Writing your full report">
          <ComputeLog title="REPORT · TYPESETTING" lines={[
            { k: "UNLOCK", v: "payment verified", status: "ok" },
            { k: "FINDINGS", v: "pair facts from the engine", status: "ok" },
            { k: "WRITER", v: "turning facts into sentences", status: "…" },
          ]} />
        </div>
      ) : (
        <>
          {single && (
            <Sec label={`§ 04.${++secNo} — Your chart`} right="Fig. 05 · deep dive">
              <Charts r={r} people={[r.people[0]]} />
            </Sec>
          )}
          {report.score && (
            <Sec label="Tab. 02 — Ashtakoota" right="8 kootas · 36 points" id="sec-kootas">
              <KootaTable kootas={report.score.kootas} guna={report.score.guna} max={report.score.gunaMax} />
            </Sec>
          )}
          {report.sections.map((s) => {
            if (!s.paragraphs.length) return null;
            const label = `§ 04.${++secNo} — ${s.title}`;
            if (s.id === "red_flags") {
              return (
                <Sec key={s.id} id={`sec-${s.id}`} label={label} right={`Ranked · ${report.redFlags.length}`}>
                  <table className="ck-table ck-rflags">
                    <thead><tr><th scope="col">Rank</th><th scope="col">Flag · fix · evidence</th></tr></thead>
                    <tbody>
                      {report.redFlags.map((x, i) => {
                        const [flag, fix] = stripNum(x.text).split(/\s*Fix:\s*/);
                        return (
                          <tr key={i}>
                            <td className="rank">{pad(i + 1)}</td>
                            <td>
                              <p className="flag">{flag}</p>
                              {fix && <p className="fix"><b>FIX</b>{fix}</p>}
                              <EvidenceChips chips={x.chips} />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </Sec>
              );
            }
            if (s.id === "next_12_months") {
              return (
                <Sec key={s.id} id={`sec-${s.id}`} label={label} right="Vimshottari">
                  <ol className="ck-tl">
                    {s.paragraphs.map((p, i) => {
                      const m = DATE_RE.exec(p.text);
                      return (
                        <li key={i}>
                          <time>{i === 0 ? "NOW" : m ? `${pad(Number(m[1]))} ${m[2].toUpperCase()} ${m[3]}` : `T+${pad(i)}`}</time>
                          <div><p>{p.text}</p><EvidenceChips chips={p.chips} /></div>
                        </li>
                      );
                    })}
                  </ol>
                </Sec>
              );
            }
            const first = f;
            return (
              <Sec key={s.id} id={`sec-${s.id}`} label={label} right={`F-${pad(first)}–F-${pad(first + s.paragraphs.length - 1)}`}>
                <ol className="ck-finds">
                  {s.paragraphs.map((p, i) => {
                    const n = f++;
                    const [main, why] = p.text.split(/\s*Why:\s*/);
                    return (
                      <li key={i} className="ck-find">
                        <span className="ck-find__no">F-{pad(n)}</span>
                        <div>
                          <p className={`ck-find__txt${i > 0 ? " is-body" : ""}`}>{main}</p>
                          {why && <p className="ck-geo" style={{ margin: "-4px 0 10px" }}>WHY · {why}</p>}
                          <EvidenceChips chips={p.chips} />
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </Sec>
            );
          })}
          {report.verdict && (
            <div className="ck-sec ck-verdict">
              <div className="ck-strip"><span>Verdict</span><span>{desktop ? "From the findings above" : "Summary"}</span></div>
              <p>{report.verdict}</p>
            </div>
          )}
          <Disclaimer />
        </>
      )}
    </section>
  );
}
