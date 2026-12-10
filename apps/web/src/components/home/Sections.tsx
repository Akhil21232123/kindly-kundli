/**
 * Server-rendered home sections (no client JS of their own; CTAs are small client islands).
 * D2 proof band · D3 how the maths works · S5 what you get · D7 objections · D10 more from AstroApocalypse.
 */
import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "@/components/ds/Icon";
import { Mascot } from "@/components/ds/Mascot";
import { MENU, REFUND_POLICY_ENABLED, tierPrice } from "@/lib/pricing";
import { FEATURE_BY_HREF } from "@/components/ux/features";
import { Counter } from "./Counter";
import { FREE_LIST, MATCH_LIST, MATHS } from "./data";
import { InlineCta } from "./InlineCta";
import { Seal } from "./Seal";

/** D2 (PRD 02 §3.3): full-bleed band, 4 items, 1px rules. No ratings exist, so no rating slot. */
export function ProofBand({ count }: { count: number | null }) {
  const items: { key: string; icon: "score" | "sun" | "koota" | "shield" | "lock"; body: ReactNode }[] = [
    count !== null
      ? { key: "count", icon: "score", body: <><Counter value={count} className="hm-band__num" /><span>kundlis checked this week</span></> }
      : { key: "eph", icon: "sun", body: <><b>Built on Swiss Ephemeris</b><span>Planet positions to the arc-second</span></> },
    count !== null
      ? { key: "eph", icon: "sun", body: <><b>Built on Swiss Ephemeris</b><span>Sidereal · Lahiri ayanamsa</span></> }
      : { key: "guna", icon: "koota", body: <><b>36-point Guna Milan</b><span>All 8 kootas, scored classically</span></> },
    { key: "data", icon: "shield", body: <><b>Birth details auto-delete in 30 days</b><span>Never sold. AI never sees names.</span></> },
    { key: "pay", icon: "lock", body: <><b>Payments by Razorpay</b><span className="hm-band__marks"><span>UPI</span><span>Cards</span><span>One-time</span></span></> },
  ];
  return (
    <section className="hm-band" aria-label="Why you can trust it">
      <ul className="hm-wrap hm-band__row">
        {items.map((it, i) => (
          <li key={it.key} className="hm-band__item" data-reveal="" style={{ ["--i" as string]: i }}>
            <Icon name={it.icon} size={24} className="hm-band__icon" />
            <p>{it.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** D3 (PRD 02 §3.4): three cards with hover/60%-visible draw-on diagrams; professor mascot peeks behind card 3. */
export function MathsCards() {
  return (
    <section className="hm-sec hm-maths" aria-labelledby="maths-h">
      <div className="hm-wrap">
        <div className="hm-maths__head" data-reveal="">
          <h2 id="maths-h" className="hm-h2">The maths is real. The jokes are ours.</h2>
          <p className="hm-lede">Every check runs the same calculations a professional astrologer&apos;s software would. Then we translate it into plain language and roast it.</p>
        </div>
        <ul className="hm-grid hm-maths__cards">
          {MATHS.map((m, i) => (
            <li key={m.id} className="hm-mcard" data-reveal="" data-draw="" style={{ ["--i" as string]: i }}>
              {i === 2 && (
                <span className="hm-mcard__prof" aria-hidden="true"><Mascot pose="reading" size={120} animated={false} decorative /></span>
              )}
              <div className="hm-mcard__in">
                <span className="hm-mcard__icon"><Icon name={m.icon} size={40} strokeWidth={1.5} /></span>
                <h3 className="hm-h3">{m.title}</h3>
                <p>{m.card}</p>
                <Diagram kind={m.id} />
                <Link href={`/how-we-calculate#${m.anchor}`} className="hm-link">How we calculate <Icon name="arrow-right" size={16} /></Link>
              </div>
            </li>
          ))}
        </ul>
        <div className="hm-after" data-reveal="">
          <InlineCta section="maths" label="Run the maths on us" />
        </div>
      </div>
    </section>
  );
}

function Diagram({ kind }: { kind: string }) {
  if (kind === "ephemeris") {
    return (
      <svg className="hm-diag" viewBox="0 0 240 64" aria-hidden="true">
        <ellipse cx="120" cy="32" rx="104" ry="22" pathLength={1} />
        <circle cx="120" cy="32" r="7" className="hm-diag__sun" />
        <circle cx="210" cy="22" r="4.5" className="hm-diag__dot" />
        <path d="M120 32 L210 22" pathLength={1} className="hm-diag__ray" />
      </svg>
    );
  }
  if (kind === "lahiri") {
    const ticks = Array.from({ length: 12 }, (_, i) => {
      const a = (i * 30 - 90) * (Math.PI / 180);
      return `M${(120 + Math.cos(a) * 20).toFixed(1)} ${(32 + Math.sin(a) * 20).toFixed(1)}L${(120 + Math.cos(a) * 28).toFixed(1)} ${(32 + Math.sin(a) * 28).toFixed(1)}`;
    }).join("");
    return (
      <svg className="hm-diag" viewBox="0 0 240 64" aria-hidden="true">
        <circle cx="120" cy="32" r="28" pathLength={1} />
        <circle cx="120" cy="32" r="20" pathLength={1} />
        <path d={ticks} pathLength={1} />
        <path d="M120 32 L134 8" pathLength={1} className="hm-diag__ray" />
      </svg>
    );
  }
  const bars = [1, 2, 3, 4, 5, 6, 7, 8];
  const got = [1, 2, 3, 2, 4, 5, 0, 8];
  return (
    <svg className="hm-diag" viewBox="0 0 240 64" aria-hidden="true">
      {bars.map((max, i) => (
        <g key={i}>
          <path d={`M${40 + i * 22} 58V${58 - max * 6}`} pathLength={1} className="hm-diag__max" />
          <path d={`M${40 + i * 22} 58V${58 - got[i] * 6}`} pathLength={1} className="hm-diag__bar" style={{ ["--d" as string]: `${i * 40}ms` }} />
        </g>
      ))}
    </svg>
  );
}

/** S5 (PRD 01 §3.6): Free vs Full Match, ≤ 4 items each, ghost "Start free check". Mobile only. */
export function WhatYouGet() {
  return (
    <section className="hm-get" aria-labelledby="get-h">
      <h2 id="get-h" className="hm-h2m" data-reveal="">Free first. Pay only if you want the full story.</h2>
      <div className="hm-get__cols">
        <div className="hm-get__col" data-reveal="" style={{ ["--i" as string]: 0 }}>
          <p className="hm-get__h"><span className="ds-pill">Free</span></p>
          <ul>{FREE_LIST.map((f) => <li key={f.text}><Icon name={f.icon} size={20} />{f.text}</li>)}</ul>
        </div>
        <div className="hm-get__col hm-get__col--paid" data-reveal="" style={{ ["--i" as string]: 1 }}>
          <p className="hm-get__h"><span className="hm-price-s">{tierPrice("match")}</span> Full Match</p>
          <ul>{MATCH_LIST.map((f) => <li key={f.text}><Icon name={f.icon} size={20} />{f.text}</li>)}</ul>
        </div>
      </div>
      <div className="hm-get__cta"><InlineCta section="what_you_get" label="Start free check" /></div>
    </section>
  );
}

/** D7 (PRD 02 §3.8): four objection blocks, H3 22px, ≤ 50 words, one proof element each. */
export function Objections() {
  return (
    <section className="hm-sec hm-obj" aria-labelledby="obj-h">
      <div className="hm-wrap">
        <h2 id="obj-h" className="hm-h2" data-reveal="">Fair questions. Straight answers.</h2>
        <div className="hm-obj__grid">
          <article className="hm-obj__item" data-reveal="" style={{ ["--i" as string]: 0 }}>
            <h3 className="hm-h3s">&ldquo;Is this real astrology or random?&rdquo;</h3>
            <p>Real. Swiss Ephemeris positions, the sidereal zodiac with Lahiri ayanamsa, and the classical 36-point Guna Milan. Same inputs, same score, every time. The jokes sit on top of the maths, never instead of it.</p>
            <div className="hm-obj__proof">
              <table className="hm-mini">
                <caption className="sr-only">Example: three of the eight kootas</caption>
                <tbody>
                  <tr><th scope="row">Tara</th><td>3 / 3</td></tr>
                  <tr><th scope="row">Graha Maitri</th><td>4 / 5</td></tr>
                  <tr><th scope="row">Nadi</th><td>8 / 8</td></tr>
                </tbody>
              </table>
              <Link href="/how-we-calculate" className="hm-link">How we calculate <Icon name="arrow-right" size={16} /></Link>
            </div>
          </article>
          <article className="hm-obj__item" data-reveal="" style={{ ["--i" as string]: 1 }}>
            <h3 className="hm-h3s">&ldquo;Is my data safe?&rdquo;</h3>
            <p>Birth details are used only to compute the charts and auto-delete after 30 days. We never sell them. The AI that writes the jokes gets computed chart facts only, never names or birth details.</p>
            <div className="hm-obj__proof">
              <span className="hm-shield"><Icon name="shield" size={28} /></span>
              <Link href="/privacy" className="hm-link">Read the privacy page <Icon name="arrow-right" size={16} /></Link>
            </div>
          </article>
          <article className="hm-obj__item" data-reveal="" style={{ ["--i" as string]: 2 }}>
            <h3 className="hm-h3s">&ldquo;We don&apos;t know the birth time.&rdquo;</h3>
            <p>Most people don&apos;t. Guna Milan runs on the Moon, so we use the Moon-based method and skip anything that needs a rising sign. If the missing time could move the score, the result tells you by how much.</p>
            <div className="hm-obj__proof">
              <span className="hm-chipline"><Icon name="clock" size={18} />Time unknown — score may shift <b className="t-mono">±2</b></span>
            </div>
          </article>
          <article className="hm-obj__item" data-reveal="" style={{ ["--i" as string]: 3 }}>
            <h3 className="hm-h3s">&ldquo;What if I don&apos;t like it?&rdquo;</h3>
            <p>
              The check is free, so you see your result before paying anything. Paying is one-time with no auto-renew.
              {REFUND_POLICY_ENABLED && " Not happy? Email us within 24 hours for a full refund. No forms."}
            </p>
            <div className="hm-obj__proof">
              {REFUND_POLICY_ENABLED ? <Seal /> : <span className="hm-shield"><Icon name="lock" size={28} /></span>}
              <Link href="/refunds" className="hm-link">Refund policy <Icon name="arrow-right" size={16} /></Link>
            </div>
          </article>
        </div>
        <div className="hm-after" data-reveal="">
          <InlineCta section="objections" label="Okay, I'm convinced" />
        </div>
      </div>
    </section>
  );
}

/** D10 (PRD 02 §3.11): 6 compact tiles from MENU, line icons, one price-pill format. */
export function MoreFrom() {
  return (
    <section className="hm-more" aria-labelledby="more-h">
      <div className="hm-wrap">
        <h2 id="more-h" className="hm-h3" data-reveal="">More from AstroApocalypse</h2>
        <ul className="hm-grid hm-more__row">
          {MENU.map((m, i) => {
            const f = FEATURE_BY_HREF[m.href];
            return (
              <li key={m.href} data-reveal="" style={{ ["--i" as string]: i }}>
                <Link href={m.href} className="hm-tile">
                  <Icon name={f?.icon ?? "star"} size={24} className="hm-tile__icon" />
                  <span className="hm-tile__name">{m.name}</span>
                  <span className="hm-tile__line">{f?.blurb}</span>
                  <span className="ds-pill hm-tile__price">{m.price}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
