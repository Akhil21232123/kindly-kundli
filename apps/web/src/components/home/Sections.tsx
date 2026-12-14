/**
 * Server-rendered home sections (design v3 §8). Client islands: InlineCta, InView (KundliChart), SealedScore.
 * § 02 The maths · § 03 Sample report · § 05 Objections · final ink band · index of products.
 */
import Link from "next/link";
import type { CSSProperties } from "react";
import { KundliChart, SealedScore } from "@/components/instrument";
import { MENU, REFUND_POLICY_ENABLED } from "@/lib/pricing";
import { FEATURE_BY_HREF } from "@/components/ux/features";
import { HERO_CTA, KOOTAS, SAMPLE } from "./data";
import { InlineCta } from "./InlineCta";
import { InView } from "./InView";
import { Rise, RuleLabel, Sec } from "./ui";

const d = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

/* ---------- § 02 The maths: three numbered method rows ---------- */
export function Maths() {
  const total = KOOTAS.reduce((s, k) => s + k.max, 0);
  return (
    <Sec id="maths" n="02" name="The maths" right="Method" labelledBy="maths-h">
      <Rise i={0} as="header" className="hm-head">
        <h2 id="maths-h" className="hm-h2">The maths is real. The jokes are ours.</h2>
        <p className="hm-lede">Every check runs the calculations a professional astrologer&apos;s software would. Then we translate the result into plain language and roast it.</p>
      </Rise>
      <ol className="hm-methods">
        <Rise i={1} as="li" className="hm-method">
          <span className="hm-method__n">01</span>
          <div className="hm-method__txt">
            <h3 className="hm-h3">Ephemeris</h3>
            <p>Every planet&apos;s position at your birth minute and place comes from the Swiss Ephemeris, the engine behind professional astrology software. Then the Lahiri ayanamsa turns it sidereal, so your rashi matches what a pandit would print.</p>
            <Link href="/how-we-calculate#ephemeris" className="hm-link">How we calculate <span aria-hidden="true">→</span></Link>
          </div>
          <figure className="hm-method__fig">
            <svg viewBox="0 0 600 240" className="hm-diag" aria-hidden="true">
              <ellipse cx="320" cy="124" rx="250" ry="92" pathLength={1} className="hm-draw" style={d(0)} />
              <path d="M320 124 H10" pathLength={1} className="hm-draw hm-draw--dash" style={d(200)} />
              <path d="M320 124 L476 52" pathLength={1} className="hm-draw" style={d(360)} />
              <path d="M260 124 A60 60 0 0 1 374 98" pathLength={1} className="hm-draw hm-draw--hair" style={d(640)} />
              <path d="M74 118 V130 M120 104 V116 M190 95 V107 M260 88 V100" pathLength={1} className="hm-draw hm-draw--hair" style={d(500)} />
              <circle cx="320" cy="124" r="5" className="hm-dot" />
              <circle cx="476" cy="52" r="9" className="hm-dot hm-dot--sig" />
              <text x="12" y="112" className="hm-diag__t">0° MESHA</text>
              <text x="306" y="86" className="hm-diag__t">λ</text>
              <text x="492" y="44" className="hm-diag__t">GRAHA</text>
              <text x="300" y="150" className="hm-diag__s">EARTH (OBSERVER)</text>
              <text x="12" y="232" className="hm-diag__s">SIDEREAL ZERO = TROPICAL ZERO − AYANAMSA (LAHIRI)</text>
            </svg>
            <figcaption className="hm-cap"><span>FIG. 02 — Longitude, measured from 0° Mesha</span></figcaption>
          </figure>
        </Rise>

        <Rise i={2} as="li" className="hm-method">
          <span className="hm-method__n">02</span>
          <div className="hm-method__txt">
            <h3 className="hm-h3">Ashtakoota</h3>
            <p>The classical 36-point Guna Milan compares the two Moons across eight kootas, each with a fixed maximum. We score every koota with the classical tables, the same way every time.</p>
            <Link href="/how-we-calculate#guna-milan" className="hm-link">The eight kootas <span aria-hidden="true">→</span></Link>
          </div>
          <figure className="hm-method__fig">
            <p className="hm-tabcap" id="tab-koota"><span>TAB. 02 — Ashtakoota</span><span>36 points</span></p>
            <table className="hm-table hm-koota" aria-labelledby="tab-koota">
              <thead><tr><th scope="col" className="hm-col-n">No.</th><th scope="col">Koota</th><th scope="col" className="hm-koota__what">Compares</th><th scope="col" className="num">Max</th></tr></thead>
              <tbody>
                {KOOTAS.map((k, i) => (
                  <tr key={k.name}>
                    <td className="hm-muted">{String(i + 1).padStart(2, "0")}</td>
                    <th scope="row">{k.name}</th>
                    <td className="hm-koota__what">{k.what}</td>
                    <td className="num">
                      <span className="hm-bar" aria-hidden="true"><i style={{ "--w": k.max / 8, ...d(200 + i * 60) } as CSSProperties} /></span>
                      {k.max}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot><tr><td /><th scope="row">Total</th><td className="hm-koota__what" /><td className="num">{total}</td></tr></tfoot>
            </table>
          </figure>
        </Rise>

        <Rise i={3} as="li" className="hm-method">
          <span className="hm-method__n">03</span>
          <div className="hm-method__txt">
            <h3 className="hm-h3">AI that only rewrites</h3>
            <p>The language model never computes anything. It receives facts the engine already worked out (Moon in Tula, Nadi 8 of 8) and rewrites them as plain sentences and jokes. No fact in, no sentence out.</p>
            <Link href="/how-we-calculate#ai" className="hm-link">What the AI sees <span aria-hidden="true">→</span></Link>
          </div>
          <figure className="hm-method__fig">
            <svg viewBox="0 0 600 240" className="hm-diag" aria-hidden="true">
              <rect x="1" y="92" width="150" height="64" pathLength={1} className="hm-draw" style={d(0)} />
              <rect x="225" y="92" width="150" height="64" pathLength={1} className="hm-draw" style={d(160)} />
              <rect x="449" y="92" width="150" height="64" pathLength={1} className="hm-draw" style={d(320)} />
              <path d="M151 124 H217 M209 116 L217 124 L209 132" pathLength={1} className="hm-draw" style={d(260)} />
              <path d="M375 124 H441 M433 116 L441 124 L433 132" pathLength={1} className="hm-draw" style={d(420)} />
              <path d="M524 92 V40 H76 V84 M68 76 L76 84 L84 76" pathLength={1} className="hm-draw hm-draw--dash" style={d(560)} />
              <path d="M288 28 L312 52 M312 28 L288 52" pathLength={1} className="hm-draw hm-draw--sig" style={d(900)} />
              <text x="76" y="120" className="hm-diag__t" textAnchor="middle">ENGINE</text>
              <text x="76" y="138" className="hm-diag__s" textAnchor="middle">computes</text>
              <text x="300" y="120" className="hm-diag__t" textAnchor="middle">FACTS</text>
              <text x="300" y="138" className="hm-diag__s" textAnchor="middle">verified</text>
              <text x="524" y="120" className="hm-diag__t" textAnchor="middle">WRITER</text>
              <text x="524" y="138" className="hm-diag__s" textAnchor="middle">rewrites</text>
              <text x="300" y="196" className="hm-diag__s" textAnchor="middle">NOTHING FLOWS BACK: THE WRITER CANNOT CHANGE A NUMBER</text>
            </svg>
            <figcaption className="hm-cap"><span>FIG. 03 — One-way pipeline</span></figcaption>
          </figure>
        </Rise>
      </ol>
      <Rise i={4} className="hm-after">
        <InlineCta section="maths" label="Run the maths on us" />
      </Rise>
    </Sec>
  );
}

/* ---------- § 03 Sample report cover (static, redacted, clearly SAMPLE) ---------- */
export function SampleReport() {
  const [a, b] = SAMPLE.people;
  return (
    <Sec id="sample" n="03" name="Sample report" right="Not a real check" labelledBy="sample-h">
      <div className="hm-sample">
        <Rise i={0} className="hm-sample__copy">
          <h2 id="sample-h" className="hm-h2">This is what lands in your chat.</h2>
          <p className="hm-lede">Sample inputs, real maths. The free result shows the charts and the findings; the score stays sealed until you unlock it.</p>
          <InlineCta section="sample" label="Make ours" />
        </Rise>
        <Rise i={1} className="hm-cover" >
          <div className="hm-cover__head">
            <span>Check № {SAMPLE.id} · Partner</span>
            <span className="hm-cover__stamp">Sample</span>
          </div>
          <div className="hm-cover__body">
            <p className="hm-cover__names">{a.name} <span className="hm-accent">×</span> {b.name}</p>
            <p className="hm-cover__inputs">
              <span>{a.name.toUpperCase()} · {a.born} · <span className="hm-nb">{a.place} · {a.geo}</span></span>
              <span>{b.name.toUpperCase()} · {b.born} · <span className="hm-nb">{b.place} · {b.geo}</span></span>
            </p>
            <div className="hm-cover__grid">
              <table className="hm-table hm-cover__tab">
                <caption className="sr-only">Chart facts for the sample pair</caption>
                <thead><tr><th scope="col"><span className="sr-only">Placement</span></th><th scope="col">{a.name}</th><th scope="col">{b.name}</th></tr></thead>
                <tbody>
                  {SAMPLE.rows.map((r) => <tr key={r.k}><th scope="row">{r.k}</th><td>{r.a}</td><td>{r.b}</td></tr>)}
                </tbody>
              </table>
              <InView className="hm-cover__chart">
                <KundliChart lagnaSign={SAMPLE.chartA.lagnaSign} planets={[...SAMPLE.chartA.planets]} size={220} title={`${a.name.toUpperCase()} · RASHI CHART`} />
              </InView>
            </div>
            <div className="hm-cover__score">
              <SealedScore sealed size="L" />
              <p className="hm-cover__note">Exact score, all 8 kootas and the full roast unlock after payment.</p>
            </div>
            <ol className="hm-findings" aria-label="Findings">
              {SAMPLE.findings.map((f) => (
                <li key={f.id}>
                  <span className="hm-findings__id">{f.id}</span>
                  <span className="hm-findings__k">{f.koota} <span className="hm-muted">{f.score}</span></span>
                  <span className="hm-findings__fact">{f.fact}</span>
                </li>
              ))}
              {SAMPLE.locked.map((t, i) => (
                <li key={t} className="is-locked">
                  <span className="hm-findings__id">L-0{i + 1}</span>
                  <span className="hm-findings__k">{t}</span>
                  <span className="hm-redact" style={{ "--w": `${[62, 48, 74][i]}%` } as CSSProperties}><span className="sr-only">Locked</span></span>
                </li>
              ))}
            </ol>
          </div>
          <div className="hm-cover__foot"><span>For entertainment only</span><span>Swiss Ephemeris · Lahiri</span></div>
        </Rise>
      </div>
    </Sec>
  );
}

/* ---------- § 05 Objections as Q/A rows ---------- */
const OBJ = [
  {
    q: "Is this real astrology or random?",
    a: "Real. Swiss Ephemeris positions, the sidereal zodiac with Lahiri ayanamsa, and the classical 36-point Guna Milan. Same inputs, same score, every time. The jokes sit on top of the maths, never instead of it.",
    proof: <>Engine · Swiss Ephemeris<br />Zodiac · Sidereal, Lahiri<br />Score · 8 kootas, 36 points</>,
    link: { href: "/how-we-calculate", label: "How we calculate" },
  },
  {
    q: "Is my data safe?",
    a: "Birth details are used only to compute the charts and auto-delete after 30 days. We never sell them. The AI that writes the jokes gets computed chart facts only, never names or birth details.",
    proof: <>Retention · 30 days<br />Sold · Never<br />AI sees · Facts only</>,
    link: { href: "/privacy", label: "Privacy" },
  },
  {
    q: "We don't know the birth time.",
    a: "Most people don't. Guna Milan runs on the Moon, so we use the Moon-based method and skip anything that needs a rising sign. If the missing time could move the score, the result says by how much.",
    proof: <>Time unknown · Score may shift ±2</>,
    link: null,
  },
  {
    q: "What if I don't like it?",
    a: `The check is free, so you see your result before paying anything. Paying is one-time, with no auto-renew.${REFUND_POLICY_ENABLED ? " Not happy? Email us within 24 hours for a full refund. No forms." : ""}`,
    proof: <>Payment · One-time<br />Auto-renew · None{REFUND_POLICY_ENABLED ? <><br />Refund · 24 hours</> : null}</>,
    link: { href: "/refunds", label: "Refund policy" },
  },
];

export function Objections() {
  return (
    <Sec id="objections" n="05" name="Objections" right="Q / A" labelledBy="obj-h" className="ds-only-desktop">
      <Rise i={0} as="header" className="hm-head">
        <h2 id="obj-h" className="hm-h2">Fair questions. Straight answers.</h2>
      </Rise>
      <ol className="hm-qa">
        {OBJ.map((o, i) => (
          <Rise key={o.q} i={i + 1} as="li" className="hm-qa__row">
            <span className="hm-qa__n">Q.{String(i + 1).padStart(2, "0")}</span>
            <h3 className="hm-qa__q">{o.q}</h3>
            <p className="hm-qa__a">{o.a}</p>
            <p className="hm-qa__proof">
              {o.proof}
              {o.link && <><br /><Link href={o.link.href} className="hm-link">{o.link.label} <span aria-hidden="true">→</span></Link></>}
            </p>
          </Rise>
        ))}
      </ol>
      <Rise i={6} className="hm-after"><InlineCta section="objections" label="Okay, I'm convinced" /></Rise>
    </Sec>
  );
}

/* ---------- Final CTA band (inverted ink) ---------- */
export function FinalCta() {
  return (
    <section className="hm-final" data-sec="" aria-labelledby="final-h">
      <div className="hm-wrap">
        <RuleLabel name="End of sheet" right="Free · 30 sec" tone="ink" />
        <div className="hm-final__grid">
          <Rise i={0}>
            <h2 id="final-h" className="hm-final__h">Still typing? Check first.</h2>
            <p className="hm-final__p">Thirty seconds, no login, no card. The message can wait.</p>
          </Rise>
          <Rise i={1} className="hm-final__cta">
            <InlineCta section="final" label={HERO_CTA} variant="primary" />
          </Rise>
        </div>
      </div>
    </section>
  );
}

/* ---------- More from AstroApocalypse: an index table ---------- */
export function MoreFrom() {
  return (
    <section className="hm-sec hm-more" data-sec="" aria-labelledby="more-h">
      <div className="hm-wrap">
        <RuleLabel name="Index" right={`${MENU.length} products`} />
        <Rise i={0} as="header" className="hm-head hm-head--row">
          <h2 id="more-h" className="hm-h3">More from AstroApocalypse</h2>
        </Rise>
        <Rise i={1}>
          <table className="hm-table hm-index">
            <thead><tr><th scope="col" className="hm-col-n">No.</th><th scope="col">Name</th><th scope="col">What</th><th scope="col" className="num">Price</th><th scope="col"><span className="sr-only">Open</span></th></tr></thead>
            <tbody>
              {MENU.map((m, i) => (
                <tr key={m.href}>
                  <td className="hm-muted">{String(i + 1).padStart(2, "0")}</td>
                  <th scope="row"><Link href={m.href} className="hm-index__a">{m.name}</Link></th>
                  <td className="hm-index__what">{FEATURE_BY_HREF[m.href]?.blurb}</td>
                  <td className="num">{m.price}</td>
                  <td className="hm-index__go" aria-hidden="true">→</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Rise>
      </div>
    </section>
  );
}
