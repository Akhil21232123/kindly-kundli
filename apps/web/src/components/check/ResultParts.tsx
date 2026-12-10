"use client";
/** Free-result pieces (PRD 01 §3.5.4, PRD 02 §5.1): share card, roasts with evidence chips, locked teasers / preview, cross-sell. */
import Link from "next/link";
import type { ReactNode } from "react";
import { Icon, Mascot, ShareCard, type IconName, type MascotHandle } from "@/components/ds";
import { tierPrice } from "@/lib/pricing";
import { article, isDataChip, KOOTA_ORDER, kootaTitle, RELS, scoreMask, type FreeResult } from "./lib";

export function EvidenceChips({ chips, className }: { chips: string[]; className?: string }) {
  if (!chips.length) return null;
  return (
    <ul className={`flex flex-wrap gap-1.5 ${className ?? ""}`} aria-label="Chart evidence">
      {chips.map((c, i) => <li key={i} className={`ck-chip${isDataChip(c) ? " ck-chip--data" : ""}`}>{c}</li>)}
    </ul>
  );
}

export function StepTitle({ n, children, id }: { n: number; children: ReactNode; id?: string }) {
  return (
    <h2 id={id} className="t-h4 mb-4 flex items-center gap-3">
      <span className="ck-stepno" aria-hidden="true">{n}</span>{children}
    </h2>
  );
}

const signsOf = (r: FreeResult) => r.people.map((p) => `${p.sun} · ${p.moonRashi} moon`);

/** Share card with the locked score (first digit + slot glyph) or, once paid, the exact score. */
export function ResultCard({ r, scoreText, line, mascotRef, desktop }: {
  r: FreeResult; scoreText?: string; line: string; mascotRef?: React.Ref<MascotHandle>; desktop: boolean;
}) {
  const locked = !scoreText;
  return (
    <div className="grid justify-items-center gap-4">
      {locked && (
        <div className="flex w-full items-center gap-3">
          <Mascot ref={mascotRef} pose="reveal" size={desktop ? 96 : 72} animated={false} decorative />
          <p className="t-body-strong text-secondary">Ooh. Your score starts with {article(r.score.firstDigit)} <span className="t-mono text-gold-400">{r.score.firstDigit}</span>.</p>
        </div>
      )}
      <ShareCard names={r.people.map((p) => p.label)} signs={signsOf(r)} kicker={RELS[r.relationship].kicker}
        score={{ text: `${scoreText ?? scoreMask(r)}/100` }} line={line} reveal={locked} />
      {r.timeUnknown && (
        <p className="ck-pill ck-pill--warn"><Icon name="clock" size={14} />Time unknown — score may shift <span className="t-mono">±2</span></p>
      )}
    </div>
  );
}

export function Roasts({ r }: { r: FreeResult }) {
  return (
    <div className="grid gap-3 desk:grid-cols-2">
      {r.roasts.map((x) => {
        const p = r.people.find((pp) => pp.key === x.key)!;
        return (
          <article key={x.key} className="ck-panel ck-panel--low space-y-3" style={{ padding: 20 }}>
            <header className="flex items-center gap-2">
              <Icon name="flame" size={18} className="text-coral-500" />
              <h3 className="t-h4 truncate" style={{ fontSize: 18 }}>{p.label}</h3>
            </header>
            <ul className="flex flex-wrap gap-1.5 text-secondary" aria-label={`${p.label}'s chart`}>
              <li className="ck-chip"><Icon name="sun" size={14} />{p.sun}</li>
              <li className="ck-chip"><Icon name="moon" size={14} />{p.moonRashi} moon</li>
              <li className="ck-chip"><Icon name="star" size={14} />{p.nakshatra}</li>
              {p.lagna && <li className="ck-chip">{p.lagna} lagna</li>}
            </ul>
            <p className="t-body-strong" style={{ fontSize: 17 }}>{x.text}</p>
            <EvidenceChips chips={x.chips} />
          </article>
        );
      })}
    </div>
  );
}

const TEASER_ICON: Record<string, IconName> = { fight_trigger: "flame", red_flag_ranking: "flag", survival_tip: "lifebuoy" };

/** Three locked rows: titles readable, bodies blurred placeholders (no real text leaks). */
export function LockedTeasers({ r }: { r: FreeResult }) {
  return (
    <ul className="grid gap-2" aria-label="Locked in the full report">
      {r.teasers.map((t, i) => (
        <li key={t.id} className="ck-locked">
          <Icon name={TEASER_ICON[t.id] ?? "lock"} size={20} className="text-gold-400" />
          <div className="min-w-0 flex-1 space-y-2">
            <p className="t-body-strong">{t.title}</p>
            <div className="ck-blurlines" aria-hidden="true"><i style={{ width: `${88 - i * 9}%` }} /><i style={{ width: `${62 + i * 7}%` }} /></div>
          </div>
          <Icon name="lock" size={18} className="text-muted" aria-label="Locked" />
        </li>
      ))}
    </ul>
  );
}

/** Desktop step ②: all 8 koota names with blurred bars + readable teaser headings (PRD 02 §5.1). */
export function LockedPreview({ r }: { r: FreeResult }) {
  const widths = [55, 70, 35, 80, 45, 62, 30, 74];
  return (
    <div className="space-y-6">
      <div>
        <p className="t-micro mb-3 flex items-center gap-2 text-secondary"><Icon name="koota" size={16} className="text-nebula-400" />All 8 kootas, scored classically</p>
        <ul className="grid grid-cols-2 gap-x-6 gap-y-3">
          {KOOTA_ORDER.map((k, i) => (
            <li key={k} className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="t-micro truncate">{kootaTitle(k)}</span>
                <Icon name="lock" size={14} className="text-muted" />
              </div>
              <div className="ck-blurbar" aria-hidden="true"><i style={{ width: `${widths[i]}%` }} /></div>
            </li>
          ))}
        </ul>
      </div>
      <LockedTeasers r={r} />
    </div>
  );
}

type X = { href: string; title: string; line: string; price: string; icon: IconName };
export function CrossSell({ post, title }: { post?: boolean; title?: string }) {
  const items: X[] = post
    ? [
        { href: "/roast", title: "Roast just yourself", line: "Your own chart, fully roasted", price: tierPrice("single"), icon: "flame" },
        { href: "/squad", title: "Check the whole squad", line: "Find the glue and the chaos agent", price: tierPrice("squad"), icon: "bestie" },
      ]
    : [
        { href: "/roast", title: "Roast yourself", line: "Your own chart, fully roasted", price: tierPrice("single"), icon: "flame" },
        { href: "/squad", title: "Bring the squad", line: "Up to 3 people", price: tierPrice("squad"), icon: "bestie" },
        { href: "/daily", title: "Daily Kalesh", line: "Today's fight forecast", price: "Free", icon: "sun" },
      ];
  return (
    <section aria-label={title ?? "More from AstroApocalypse"} className="space-y-3">
      <h2 className="t-micro font-bold uppercase tracking-[0.12em] text-muted">{title ?? "More from AstroApocalypse"}</h2>
      <div className="ck-xsell">
        {items.map((x) => (
          <Link key={x.href} href={x.href} className="ck-xcard">
            <span className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 font-bold"><Icon name={x.icon} size={18} className="text-gold-400" />{x.title}</span>
              <span className="ck-pricepill">{x.price}</span>
            </span>
            <span className="t-micro text-secondary">{x.line}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function Disclaimer() {
  return <p className="t-legal text-center text-muted">For entertainment only. Not advice on health, money, relationships or marriage.</p>;
}
