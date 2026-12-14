"use client";
/**
 * Free-result pieces as a v3 "report cover" (design v3 §8, PRD 01 §3.5.4, PRD 02 §5.1): header strip, names, the
 * chart-facts table, a North-Indian chart per person, the sealed score, roasts as numbered findings with mono
 * evidence, locked sections as redacted table rows, and the cross-sell index. No part of the score is ever here
 * before payment: the SealedScore is a solid redaction block.
 */
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { KundliChart, SealedScore, SIGN_INDEX, type KundliPlanet } from "@/components/instrument";
import { tierPrice } from "@/lib/pricing";
import { KOOTA_ORDER, kootaTitle, RELS, SEALED_COPY, stripDate, type FreeResult } from "./lib";

/* ---------- section with a rule that draws in, then the label types, then the body fades up (§7) ---------- */
export function useOnceVisible<T extends HTMLElement>(ratio: number) {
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

export function Sec({ label, right, children, id, className, as = "h2", labelId }: {
  label: ReactNode; right?: ReactNode; children: ReactNode; id?: string; className?: string; as?: "h2" | "h3"; labelId?: string;
}) {
  const [ref, inView] = useOnceVisible<HTMLElement>(0.12);
  const H = as;
  return (
    <section ref={ref} id={id} aria-labelledby={labelId} className={`ck-sec ck-drawn${inView ? " is-in" : ""} ${className ?? ""}`}>
      <div className="ck-sech"><H id={labelId}>{label}</H>{right ? <span>{right}</span> : null}</div>
      <div className="ck-secbody">{children}</div>
    </section>
  );
}

export function EvidenceChips({ chips, className }: { chips: string[]; className?: string }) {
  if (!chips.length) return null;
  return (
    <ul className={`ck-ev ${className ?? ""}`} aria-label="Chart evidence">
      {chips.map((c, i) => <li key={i} className="ck-chip">{c}</li>)}
    </ul>
  );
}

/* ---------- cover ---------- */
export function HeadStrip({ r, tier }: { r: FreeResult; tier?: string | null }) {
  return (
    <div className="ck-headstrip">
      <span>Check № {r.id.toUpperCase()} · {RELS[r.relationship].label} · {stripDate(r.created)}</span>
      <span>{tier ? `Unsealed · ${tier}` : "Free result · Sealed"}</span>
    </div>
  );
}

export function Names({ r, headRef }: { r: FreeResult; headRef?: React.Ref<HTMLHeadingElement> }) {
  return (
    <h1 ref={headRef} tabIndex={-1} className="ck-names">
      <span className="ck-n1">{r.people[0].label}</span><span className="ck-x" aria-label="and">×</span><span className="ck-n2">{r.people[1].label}</span>
    </h1>
  );
}

const cap = (x: string | null | undefined) => (x ? x.charAt(0).toUpperCase() + x.slice(1) : "—");

/** TAB. 01: the two charts' key facts side by side (names only, no degrees). */
export function FactsTable({ r }: { r: FreeResult }) {
  const [a, b] = r.people;
  const rows: [string, string, string][] = [
    ["Sun · sidereal", cap(a.sunRashi), cap(b.sunRashi)],
    ["Sun · western", a.sun, b.sun],
    ["Moon rashi", a.moonRashi, b.moonRashi],
    ["Nakshatra", a.nakshatra, b.nakshatra],
    ["Lagna", a.timeKnown ? cap(a.lagnaRashi) : "—", b.timeKnown ? cap(b.lagnaRashi) : "—"],
    ["Birth time", a.timeKnown ? "Known" : "Not given", b.timeKnown ? "Known" : "Not given"],
  ];
  return (
    <table className="ck-table ck-facts">
      <caption className="sr-only">Chart facts for {a.label} and {b.label}</caption>
      <thead><tr><th scope="col"><span className="sr-only">Fact</span></th><th scope="col">A · {a.label}</th><th scope="col">B · {b.label}</th></tr></thead>
      <tbody>
        {rows.map(([k, x, y]) => (
          <tr key={k}><td className="k">{k}</td><td className={x === "—" || x === "Not given" ? "muted" : ""}>{x}</td><td className={y === "—" || y === "Not given" ? "muted" : ""}>{y}</td></tr>
        ))}
      </tbody>
    </table>
  );
}

type Person = FreeResult["people"][number];
export function chartFor(p: Person): { lagnaSign: number; basis: "LAGNA" | "CHANDRA"; planets: KundliPlanet[] } | null {
  if (!p.planets?.length) return null;
  const lag = p.timeKnown && p.lagnaRashi ? SIGN_INDEX[p.lagnaRashi] : SIGN_INDEX[p.moonRashi];
  if (lag == null) return null;
  const planets = p.planets.filter((x) => SIGN_INDEX[x.rashi] != null).map((x) => ({ id: x.id, signIndex: SIGN_INDEX[x.rashi], retrograde: x.retro && x.id !== "RA" && x.id !== "KE" }));
  return { lagnaSign: lag, basis: p.timeKnown && p.lagnaRashi ? "LAGNA" : "CHANDRA", planets };
}

/** FIG. 02: a North-Indian chart per person (lagna when the birth time is known, else the Moon sign as house 1). */
export function Charts({ r, people }: { r: FreeResult; people?: Person[] }) {
  const list = people ?? r.people;
  const charts = list.map((p) => ({ p, c: chartFor(p) })).filter((x) => x.c);
  const [ref, inView] = useOnceVisible<HTMLDivElement>(0.25);
  if (!charts.length) return null;
  return (
    <div ref={ref} className="ck-charts" style={list.length === 1 ? { gridTemplateColumns: "minmax(0, 360px)" } : undefined}>
      {charts.map(({ p, c }) => (
        <div key={p.key}>
          <p className="ck-chartname"><span>{p.key.toUpperCase()} · {p.label}</span><span>{c!.basis === "LAGNA" ? "Lagna" : "Chandra"}</span></p>
          {inView ? <KundliChart lagnaSign={c!.lagnaSign} planets={c!.planets} basis={c!.basis} size={360}
            title={c!.basis === "LAGNA" ? "Rashi chart · whole sign" : "Moon as house 1"} /> : <div style={{ aspectRatio: "1 / 1.12" }} />}
        </div>
      ))}
    </div>
  );
}

/** FIG. 01: the score. Sealed = solid redaction block (no digits at all). After payment the blind opens. */
export function ScorePanel({ r, value, guna, single, verdict }: { r: FreeResult; value: number | null; guna?: number | null; single?: boolean; verdict?: string | null }) {
  const open = value != null;
  return (
    <div className="ck-score" id="score-panel">
      <div className="ck-strip"><span>Fig. 01 — Compatibility index</span><span>Guna Milan · 36-pt</span></div>
      <div className="ck-score__body">
        <SealedScore sealed={!open} value={value} />
        <div>
          {open ? (
            <>
              <p className="ck-score__copy">{verdict?.split(/(?<=[.!?])\s/)[0] || "Unsealed."}</p>
              <p className="ck-score__meta">{guna != null ? <>Guna Milan <b>{guna}/36</b> → <b>{Math.round(value!)}/100</b> · </> : null}<b>TAB. 02</b> below has every koota.</p>
            </>
          ) : (
            <>
              <p className="ck-score__copy">{single ? "Your own chart is unlocked. The match score stays sealed until you unlock Match." : SEALED_COPY}</p>
              <p className="ck-score__meta">Computed {stripDate(r.created)} · Lahiri · 8 kootas</p>
            </>
          )}
          {r.timeUnknown && <p className="ck-warn" style={{ marginTop: 10 }}>⚠ Birth time missing for one of you: lagna facts skipped, score may shift ±2</p>}
        </div>
      </div>
    </div>
  );
}

/** Roasts as numbered findings: F-01 · RIYA · MOON IN SIMHA. */
export function Findings({ r }: { r: FreeResult }) {
  return (
    <ol className="ck-finds">
      {r.roasts.map((x, i) => {
        const p = r.people.find((pp) => pp.key === x.key)!;
        return (
          <li key={x.key} className="ck-find">
            <span className="ck-find__no">F-{String(i + 1).padStart(2, "0")}</span>
            <div>
              <p className="ck-find__who">{p.key.toUpperCase()} · {p.label} · Moon in {p.moonRashi}</p>
              <p className="ck-find__txt">{x.text}</p>
              <EvidenceChips chips={x.chips} />
            </div>
          </li>
        );
      })}
    </ol>
  );
}

const RED_W = [62, 78, 44, 70, 55, 84, 48, 66, 74, 52, 80];
/** TAB. 02: what the full report holds, as redacted rows (titles readable, contents never sent). */
export function SealedRows({ r, kootas = true }: { r: FreeResult; kootas?: boolean }) {
  const rows = [
    ...(kootas ? KOOTA_ORDER.map((k) => ({ id: k, title: kootaTitle(k), kind: "Koota" })) : []),
    ...r.teasers.map((t) => ({ id: t.id, title: t.title, kind: "Section" })),
  ];
  return (
    <table className="ck-table ck-sealtab" aria-label="Sealed in the full report">
      <thead><tr><th scope="col">№</th><th scope="col">Item</th><th scope="col" style={{ width: "34%" }}>Content</th><th scope="col" className="num">State</th></tr></thead>
      <tbody>
        {rows.map((x, i) => (
          <tr key={x.id}>
            <td className="muted">{String(i + 1).padStart(2, "0")}</td>
            <td>{x.title}</td>
            <td aria-label="Redacted"><span className="ck-red" style={{ width: `${RED_W[i % RED_W.length]}%` }} /></td>
            <td className="lock">■ Sealed</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

type X = { href: string; title: string; line: string; price: string };
export function CrossSell({ post, title }: { post?: boolean; title?: string }) {
  const items: X[] = post
    ? [
        { href: "/roast", title: "Rashi Roast", line: "Your own chart, fully roasted", price: tierPrice("single") },
        { href: "/squad", title: "Squad check", line: "Find the glue and the chaos agent", price: tierPrice("squad") },
        { href: "/daily", title: "Daily Kalesh", line: "Today's fight forecast", price: "Free" },
      ]
    : [
        { href: "/roast", title: "Rashi Roast", line: "Your own chart, fully roasted", price: tierPrice("single") },
        { href: "/squad", title: "Squad check", line: "Up to 3 people", price: tierPrice("squad") },
        { href: "/daily", title: "Daily Kalesh", line: "Today's fight forecast", price: "Free" },
      ];
  return (
    <Sec label={title ?? "Index — more instruments"} right={`${items.length} entries`}>
      <table className="ck-table ck-index">
        <thead><tr><th scope="col">№</th><th scope="col">Instrument</th><th scope="col" className="num">Price</th><th scope="col"><span className="sr-only">Open</span></th></tr></thead>
        <tbody>
          {items.map((x, i) => (
            <tr key={x.href} onClick={(e) => { if (!(e.target as HTMLElement).closest("a")) (e.currentTarget.querySelector("a") as HTMLAnchorElement | null)?.click(); }}>
              <td className="muted">{String(i + 1).padStart(2, "0")}</td>
              <td className="name"><Link href={x.href} className="ck-link" style={{ textDecoration: "none" }}>{x.title}</Link><span className="muted" style={{ display: "block", fontSize: 11 }}>{x.line}</span></td>
              <td className="num">{x.price}</td>
              <td className="arrow" aria-hidden="true">→</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Sec>
  );
}

export function Disclaimer() {
  return <p className="ck-legal" style={{ textAlign: "center", marginTop: 32 }}>For entertainment only. Not advice on health, money, relationships or marriage.</p>;
}
