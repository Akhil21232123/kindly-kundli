"use client";
/**
 * Paid report, rendered in place (PRD 01 §5.6, PRD 02 §5.4, PRD 03 §4.2–4.3): score count-up from the first digit
 * (800ms), Guna x/36, 8 koota bars (lime data layer, pink when low, fill at 40% visible, 70ms stagger), sections with evidence
 * chips, ranked red flags + fixes, survival tips, verdict, "The next 12 months"; 3px pink reading-progress bar.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button, Icon, Mascot, Odometer, Skeleton, SkeletonText, type IconName, type MascotHandle } from "@/components/ds";
import { EvidenceChips, Disclaimer } from "./ResultParts";
import type { FreeResult, ReportReady } from "./lib";

const SECTION_ICON: Record<string, IconName> = {
  chemistry: "crush", communication: "partner", fights: "flame", money: "score", next_12_months: "clock", red_flags: "flag",
  doshas: "koota", survival_tips: "lifebuoy", core: "sun", power: "star", yogas: "star", era: "moon", manglik: "flame",
};

function useOnceVisible<T extends HTMLElement>(ratio: number) {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || inView) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setInView(true); io.disconnect(); } }, { threshold: ratio });
    io.observe(el);
    return () => io.disconnect();
  }, [ratio, inView]);
  return [ref, inView] as const;
}

function Reveal({ children, className, id }: { children: ReactNode; className?: string; id?: string }) {
  const [ref, inView] = useOnceVisible<HTMLDivElement>(0.15);
  return <div ref={ref} id={id} className={`ck-reveal${inView ? " is-in" : ""} ${className ?? ""}`}>{children}</div>;
}

function KootaBars({ kootas }: { kootas: NonNullable<ReportReady["score"]>["kootas"] }) {
  const [ref, inView] = useOnceVisible<HTMLUListElement>(0.4);
  return (
    <ul ref={ref} className={`ck-bars grid gap-4 desk:grid-cols-2 desk:gap-x-8${inView ? " is-in" : ""}`}>
      {kootas.map((k, i) => { const low = k.max > 0 && k.score / k.max < 0.34; return (
        <li key={k.id} className="space-y-1.5">
          <div className="flex items-baseline justify-between gap-3">
            <span className="font-semibold">{k.title}</span>
            <span className={`t-data ${low ? "text-pink-500" : "text-lime-400"}`}>{k.score}/{k.max}</span>
          </div>
          <div className={`ck-bar${low ? " is-low" : ""}`} role="meter" aria-label={k.title} aria-valuemin={0} aria-valuemax={k.max} aria-valuenow={k.score}>
            <i style={{ ["--v" as string]: String(k.max ? k.score / k.max : 0), transitionDelay: `${i * 70}ms` }} />
          </div>
          <p className="t-micro text-secondary">{k.line}</p>
        </li>
      ); })}
    </ul>
  );
}

const stripNum = (t: string) => t.replace(/^\s*\d+[.)]\s*/, "");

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

export function ReportView({ r, report, mascotRef, desktop, glow, onStory, onSkip, children }: {
  r: FreeResult;
  report: ReportReady | null;
  mascotRef: React.Ref<MascotHandle>;
  desktop: boolean;
  glow: boolean;
  onStory: () => void;
  onSkip: () => void;
  children?: ReactNode;
}) {
  const containerRef = useRef<HTMLElement>(null);
  const [score, setScore] = useState<string | null>(null);
  const value = report?.score?.value;
  useEffect(() => {
    if (value == null) return;
    setScore(String(Number(r.score.firstDigit) * 10 ** Math.max(0, String(Math.round(value)).length - 1)));
    const t = window.setTimeout(() => setScore(String(Math.round(value))), 60);
    return () => clearTimeout(t);
  }, [value, r.score.firstDigit]);

  const single = report ? report.tier === "single" : false;
  const names = single ? r.people[0].label : `${r.people[0].label} × ${r.people[1].label}`;

  return (
    <section ref={containerRef} id="report" aria-labelledby="report-h" className="space-y-6" onClick={onSkip}>
      <ReadingBar target={containerRef} />
      <header className={`ck-panel grid justify-items-center gap-3 text-center${glow ? " ck-glow" : ""}`}>
        <Mascot ref={mascotRef} pose="success" size={desktop ? 160 : 120} decorative />
        <p className="t-kicker">{single ? "Single Scan · your own chart" : report?.tier === "squad" ? "Squad report" : "Full report"}</p>
        <h2 id="report-h" tabIndex={-1} className="t-h2 outline-none">{names}</h2>
        {!single && (
          <div className="grid justify-items-center gap-1" aria-live="polite">
            <p className="t-score-xl text-lime-400">
              {score ? <Odometer value={score} duration={800} /> : <><span>{r.score.firstDigit}</span><span className="ck-slot">?</span></>}
              <span className="t-mono text-secondary" style={{ fontSize: "0.33em" }}>/100</span>
            </p>
            {report?.score && <p className="t-micro text-secondary">Guna Milan <span className="t-data text-primary">{report.score.guna}/{report.score.gunaMax}</span></p>}
          </div>
        )}
        {report?.timeUnknown && <p className="ck-pill ck-pill--warn"><Icon name="clock" size={14} />Time unknown — score may shift <span className="t-mono">±2</span></p>}
        {report && report.story.length > 0 && (
          <Button variant="secondary" iconLeft="story" onClick={(e) => { e.stopPropagation(); onStory(); }}>Play story mode</Button>
        )}
      </header>

      {children}

      {!report ? (
        <div className="ck-panel space-y-4" aria-busy="true" aria-label="Writing your report">
          <div className="flex items-center gap-3"><Mascot pose="reading" size={desktop ? 96 : 72} animated={false} decorative /><p className="t-body-strong" aria-live="polite">Writing your full report…</p></div>
          <Skeleton height={22} width="40%" /><SkeletonText lines={4} />
          <Skeleton height={22} width="35%" /><SkeletonText lines={3} />
        </div>
      ) : (
        <>
          {report.score && (
            <Reveal className="ck-panel space-y-5">
              <h3 className="t-h3 flex items-center gap-2"><Icon name="koota" size={22} className="text-lime-400" />All 8 kootas</h3>
              <KootaBars kootas={report.score.kootas} />
            </Reveal>
          )}
          {report.sections.map((s) => {
            if (!s.paragraphs.length) return null;
            const icon = SECTION_ICON[s.id] ?? "star";
            const head = <h3 className="t-h3 flex items-center gap-2"><Icon name={icon} size={22} className="text-lime-400" />{s.title}</h3>;
            if (s.id === "red_flags") {
              return (
                <Reveal key={s.id} id={`sec-${s.id}`} className="ck-panel space-y-4">
                  {head}
                  <ol className="grid gap-4">
                    {report.redFlags.map((f, i) => {
                      const [flag, fix] = stripNum(f.text).split(/\s*Fix:\s*/);
                      return (
                        <li key={i} className="flex gap-3">
                          <span className="ck-stepno" style={{ borderColor: "var(--pink-500)", color: "var(--pink-500)" }} aria-label={`Rank ${i + 1}`}>{i + 1}</span>
                          <div className="space-y-2">
                            <p className="t-body-strong">{flag}</p>
                            {fix && <p className="t-body text-secondary"><span className="font-semibold text-success-500">Fix: </span>{fix}</p>}
                            <EvidenceChips chips={f.chips} />
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                </Reveal>
              );
            }
            if (s.id === "survival_tips") {
              return (
                <Reveal key={s.id} id={`sec-${s.id}`} className="ck-panel space-y-4">
                  {head}
                  <ul className="grid gap-4">
                    {s.paragraphs.map((p, i) => (
                      <li key={i} className="flex gap-3">
                        <Icon name="lifebuoy" size={20} className="mt-0.5 flex-none text-success-500" />
                        <div className="space-y-2"><p className="t-body">{p.text}</p><EvidenceChips chips={p.chips} /></div>
                      </li>
                    ))}
                  </ul>
                </Reveal>
              );
            }
            return (
              <Reveal key={s.id} id={`sec-${s.id}`} className="ck-panel space-y-4">
                {head}
                {s.paragraphs.map((p, i) => (
                  <div key={i} className="space-y-2">
                    <p className="t-body">{p.text}</p>
                    <EvidenceChips chips={p.chips} />
                  </div>
                ))}
              </Reveal>
            );
          })}
          {report.verdict && (
            <Reveal className="ck-panel space-y-3 text-center">
              <p className="t-kicker">Verdict</p>
              <p className="t-h3">{report.verdict}</p>
            </Reveal>
          )}
          <Disclaimer />
        </>
      )}
    </section>
  );
}
