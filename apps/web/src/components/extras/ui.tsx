/**
 * Shared layout pieces for the extras (Rashi Roast, Kalesh Decoder, Squad, Daily, Quest, Leaderboard, Orbit),
 * design v3 "Instrument" (docs/design-v3.md): paper + ink, 1px rules, mono labels, numbered sections.
 * Server-safe. Styles in ./extras.css.
 */
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import "./extras.css";

/** Page container: 4-col mobile with 16px margins, 12-col desktop (max 1320). `cols` draws the faint column grid. */
export function Page({ children, className = "", narrow = false, cols = true }: { children: ReactNode; className?: string; narrow?: boolean; cols?: boolean }) {
  return (
    <main className={`x-page ${narrow ? "x-page--narrow" : ""} ${className}`}>
      {cols && !narrow && <div className="x-cols" aria-hidden="true">{Array.from({ length: 12 }, (_, i) => <i key={i} style={{ animationDelay: `${i * 30}ms` }} />)}</div>}
      {children}
    </main>
  );
}

/** Section label row: full-width ink rule that draws across, `§ 01` left, name, coordinate/date right. */
export function Strip({ n, name, right, delay = 0, className = "" }: { n?: string; name: ReactNode; right?: ReactNode; delay?: number; className?: string }) {
  return (
    <div className={`x-strip ${className}`} style={{ "--d": `${delay}ms` } as CSSProperties}>
      {n && <span>§ {n}</span>}
      <span className="x-strip__mid">{name}</span>
      {right && <span className="x-strip__r">{right}</span>}
    </div>
  );
}

/** Two-column desktop layout: main (cols 1–7) + aside (cols 8–12, sticky). Stacks on mobile. */
export function Split({ main, aside, asideFirstOnMobile = false, sticky = true }: { main: ReactNode; aside: ReactNode; asideFirstOnMobile?: boolean; sticky?: boolean }) {
  return (
    <div className="x-grid">
      <div className={`x-c7 x-stack min-w-0 ${asideFirstOnMobile ? "order-2 desk:order-1" : ""}`}>{main}</div>
      <aside className={`x-s8 min-w-0 ${asideFirstOnMobile ? "order-1 desk:order-2" : ""}`}>
        <div className={`x-stack ${sticky ? "x-sticky" : ""}`}>{aside}</div>
      </aside>
    </div>
  );
}

/** Landing layout: hero (+ figure below it) in cols 1–7, form panel in cols 8–12. Mobile: hero → form → below. */
export function LandingGrid({ hero, form, below }: { hero: ReactNode; form: ReactNode; below?: ReactNode }) {
  return (
    <div className="x-grid">
      <div className="x-c7 min-w-0 desk:row-start-1">{hero}</div>
      <div className="x-s8 min-w-0 desk:row-span-2 desk:row-start-1"><div className="x-sticky">{form}</div></div>
      {below && <div className="x-c7 min-w-0 desk:row-start-2">{below}</div>}
    </div>
  );
}

export function Eyebrow({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`x-eyebrow ${className}`}>{children}</p>;
}
/** Back-compat alias. */
export const Kicker = Eyebrow;

/** Eyebrow · H1 · lede. Highlighted words via <Hl> (signal-ink text). */
export function Hero({ kicker, title, lede, size = "l", children }: { kicker?: ReactNode; title: ReactNode; lede?: ReactNode; size?: "l" | "m"; align?: "left" | "center"; children?: ReactNode }) {
  return (
    <header>
      {kicker && <Eyebrow className="x-in mb-4" >{kicker}</Eyebrow>}
      <h1 className={`x-h1 ${size === "m" ? "x-h1--m" : ""} x-in`} style={{ "--d": "180ms" } as CSSProperties}>{title}</h1>
      {lede && <p className="x-lede x-in mt-4 desk:mt-6" style={{ "--d": "260ms" } as CSSProperties}>{lede}</p>}
      {children}
    </header>
  );
}

export const Hl = ({ children }: { children: ReactNode }) => <span className="x-sig">{children}</span>;

/** Panel: 1px ink border (or paper-2 fill) with a mono header strip, label left, id/number right. */
export function Panel({ label, id, children, tone = "line", className = "", bodyClass = "", as: Tag = "section", ...rest }: {
  label?: ReactNode; id?: ReactNode; children: ReactNode; tone?: "line" | "fill" | "verify"; className?: string; bodyClass?: string; as?: "section" | "div" | "article";
} & Omit<React.HTMLAttributes<HTMLElement>, "id">) {
  return (
    <Tag className={`x-panel ${tone !== "line" ? `x-panel--${tone}` : ""} ${className}`} {...rest}>
      {label != null && <div className="x-panel__head"><span>{label}</span>{id != null && <span>{id}</span>}</div>}
      <div className={`x-panel__body ${bodyClass}`}>{children}</div>
    </Tag>
  );
}

/** FIG./TAB. wrapper with a ruled mono caption. */
export function Fig({ children, cap, capRight, className = "" }: { children: ReactNode; cap: ReactNode; capRight?: ReactNode; className?: string }) {
  return (
    <figure className={`x-fig ${className}`}>
      {children}
      <figcaption className="x-fig__cap"><span>{cap}</span>{capRight && <span>{capRight}</span>}</figcaption>
    </figure>
  );
}

/** Numbered findings (F-01 · label · text). */
export function Findings({ items, prefix = "F", quoteFirst = false }: { items: { k: ReactNode; t: ReactNode }[]; prefix?: string; quoteFirst?: boolean }) {
  return (
    <ol className="x-find">
      {items.map((it, i) => (
        <li key={i}>
          <span className="x-find__id">{prefix}-{String(i + 1).padStart(2, "0")}</span>
          <div className="min-w-0">
            <p className="x-find__k">{it.k}</p>
            <p className={`x-find__t ${quoteFirst && i === 0 ? "x-find__t--q" : ""}`}>{it.t}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

/** Key/value definition rows. */
export function Facts({ rows, className = "" }: { rows: { k: ReactNode; v: ReactNode; mono?: boolean }[]; className?: string }) {
  return (
    <dl className={`x-dl ${className}`}>
      {rows.map((r, i) => (
        <div key={i} className="contents">
          <dt>{r.k}</dt>
          <dd className={r.mono ? "num" : ""}>{r.v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Locked sections as redacted table rows: titles visible, contents as ink bars (no fake text). */
export function LockedRows({ rows, label = "Sealed until unlock" }: { rows: string[]; label?: string; blurred?: ReactNode }) {
  return (
    <table className="x-table x-locked">
      <caption>{label}</caption>
      <thead><tr><th>№</th><th>Section</th><th className="num">Status</th></tr></thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={r}>
            <td className="x-muted">{String(i + 1).padStart(2, "0")}</td>
            <td>{r}</td>
            <td className="num"><span className="x-redact" style={{ width: `${48 + ((i * 37) % 40)}%` }} aria-label="sealed" /></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Mono notice under a primary button (replaces the 18+ checkbox: design v3 §9). */
export function Notice({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`x-notice ${className}`}>{children}</p>;
}
export function AgeNotice({ verb = "continuing", whose = "their" }: { verb?: string; whose?: "their" | "your" }) {
  return (
    <Notice>By {verb}, you confirm you&apos;re 18+ and okay using {whose} details · <Link href="/privacy">Privacy</Link></Notice>
  );
}

/** Small mono spec row under a CTA: `NO LOGIN · NO CARD · …` */
export function Reassure({ items, className = "" }: { items: { text: string }[]; className?: string }) {
  return <p className={`x-label ${className}`}>{items.map((i) => i.text).join(" · ")}</p>;
}

/** "For entertainment only": on every result screen (CLAUDE.md rule 7). */
export function Disclaimer({ className = "", extra }: { className?: string; extra?: ReactNode }) {
  return (
    <p className={`x-disclaimer ${className}`}>
      <span>For entertainment only. Not advice on health, money, relationships or marriage.</span>
      <span>{extra ?? "Swiss Ephemeris · Lahiri ayanamsa"}</span>
    </p>
  );
}

/** Error line in mono with the ERR prefix. */
export function Err({ children }: { children: ReactNode }) {
  return <p role="alert" className="x-err">{children}</p>;
}

/** Ruled list of links (instead of cards with icons). */
export function RowLinks({ items }: { items: { href: string; n?: string; t: ReactNode; d?: ReactNode }[] }) {
  return (
    <nav>
      {items.map((it) => (
        <Link key={it.href} href={it.href} className="x-rowlink">
          <span className="x-label">{it.n}</span>
          <span><span className="x-rowlink__t block">{it.t}</span>{it.d && <span className="x-micro">{it.d}</span>}</span>
          <span className="x-rowlink__arr" aria-hidden="true">→</span>
        </Link>
      ))}
    </nav>
  );
}

/** Segmented level meter (0..n), ink segments; `hotFrom` segments onward use signal. */
export function Meter({ value, n = 10, hotFrom, label, scale }: { value: number; n?: number; hotFrom?: number; label: string; scale?: [string, string, string] }) {
  return (
    <div role="meter" aria-valuemin={0} aria-valuemax={n} aria-valuenow={value} aria-label={label}>
      <div className="x-meter" style={{ "--n": n } as CSSProperties}>
        {Array.from({ length: n }, (_, i) => (
          <i key={i} className={i < value ? `on${hotFrom != null && i >= hotFrom ? " hot" : ""}` : ""} style={i < value ? { animationDelay: `${300 + i * 50}ms` } : undefined} />
        ))}
      </div>
      {scale !== undefined || n <= 20 ? <div className="x-scale">{(scale ?? ["0", String(n / 2), String(n)]).map((t, i) => <span key={i}>{t}</span>)}</div> : null}
    </div>
  );
}

/** Today in IST as "11 DEC 2026". */
export function istDate(d = new Date()) {
  return d.toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", year: "numeric" }).toUpperCase();
}
