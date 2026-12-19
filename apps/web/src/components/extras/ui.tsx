/**
 * Shared layout pieces for the extra products (Rashi Roast, Kalesh Decoder, Squad, Daily, Quest, Orbit pages).
 * Server-safe. Tokens only (PRD 03); every number in mono; icons, never emoji.
 */
import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/ds";

/** Page container: 16 / 20 / 24px insets on mobile (360 / 390 / 430), 12-col desktop grid from 1024. */
export function Page({ children, className = "", narrow = false }: { children: ReactNode; className?: string; narrow?: boolean }) {
  return (
    <main className={`mx-auto w-full ${narrow ? "max-w-[760px]" : "max-w-[1280px]"} px-4 pb-24 pt-6 min-[390px]:px-5 min-[430px]:px-6 desk:px-10 desk:pb-32 desk:pt-12 ${className}`}>
      {children}
    </main>
  );
}

/** Two-column desktop layout: main (cols 1–7) + aside (cols 8–12, sticky). Stacks on mobile. */
export function Split({ main, aside, asideFirstOnMobile = false, sticky = true }: { main: ReactNode; aside: ReactNode; asideFirstOnMobile?: boolean; sticky?: boolean }) {
  return (
    <div className="grid grid-cols-1 gap-6 desk:grid-cols-12 desk:gap-10">
      <div className={`min-w-0 space-y-5 desk:col-span-7 desk:space-y-6 ${asideFirstOnMobile ? "order-2 desk:order-1" : ""}`}>{main}</div>
      <aside className={`min-w-0 desk:col-span-5 ${asideFirstOnMobile ? "order-1 desk:order-2" : ""}`}>
        <div className={`space-y-5 ${sticky ? "desk:sticky desk:top-[calc(var(--header-h)+24px)]" : ""}`}>{aside}</div>
      </aside>
    </div>
  );
}

export function Kicker({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`t-kicker ${className}`}>{children}</p>;
}

/** Hero copy block (kicker · H1 · lede). Highlighted words use solid pink via <Hl> (the accent), never the lime CTA fill. */
export function Hero({ kicker, title, lede, align = "left", children }: { kicker?: ReactNode; title: ReactNode; lede?: ReactNode; align?: "left" | "center"; children?: ReactNode }) {
  return (
    <header className={`rise ${align === "center" ? "text-center" : ""}`}>
      {kicker && <Kicker className="mb-3">{kicker}</Kicker>}
      <h1 className="t-display-xl text-balance">{title}</h1>
      {lede && <p className={`t-body-l mt-3 max-w-[560px] text-secondary ${align === "center" ? "mx-auto" : ""}`}>{lede}</p>}
      {children}
    </header>
  );
}

export const Hl = ({ children }: { children: ReactNode }) => <span className="text-pink-500">{children}</span>;

/** Line-icon list, ≤ 4 items (PRD 03 §2.3). */
export function IconList({ items, tone = "default", className = "" }: { items: { icon: IconName; text: ReactNode }[]; tone?: "default" | "trust" | "locked"; className?: string }) {
  const ic = tone === "trust" ? "text-trust-300" : tone === "locked" ? "text-muted" : "text-lime-400";
  return (
    <ul className={`space-y-3 ${className}`}>
      {items.map((it, i) => (
        <li key={i} className="flex items-start gap-3">
          <Icon name={it.icon} size={20} className={`mt-0.5 shrink-0 ${ic}`} />
          <span className="t-body text-primary">{it.text}</span>
        </li>
      ))}
    </ul>
  );
}

/** Locked preview rows: titles visible, body blurred (information gap, PRD 01 §3.5.4). */
export function LockedRows({ rows, blurred }: { rows: string[]; blurred?: ReactNode }) {
  return (
    <div>
      <ul className="grid grid-cols-1 gap-2 min-[390px]:grid-cols-2">
        {rows.map((r) => (
          <li key={r} className="flex min-h-12 items-center gap-3 rounded-sm border border-subtle bg-surface-1 px-3 py-2">
            <Icon name="lock" size={18} className="shrink-0 text-muted" />
            <span className="t-micro text-secondary">{r}</span>
          </li>
        ))}
      </ul>
      {blurred && <p className="blur-lock t-body mt-4 text-secondary" aria-hidden="true">{blurred}</p>}
    </div>
  );
}

/** Chart fact pills (sun / moon / nakshatra / lagna). Mono for the data. */
export function FactPills({ items, className = "" }: { items: { icon: IconName; label: string; value: string }[]; className?: string }) {
  return (
    <ul className={`flex flex-wrap gap-2 ${className}`}>
      {items.map((f) => (
        <li key={f.label} className="inline-flex min-h-9 items-center gap-2 rounded-pill border border-subtle bg-surface-3 px-3 py-1.5">
          <Icon name={f.icon} size={16} className="text-lime-400" />
          <span className="t-micro text-muted">{f.label}</span>
          <span className="t-micro font-semibold text-primary">{f.value}</span>
        </li>
      ))}
    </ul>
  );
}

/** Small reassurance row under a primary CTA (13px muted, line icons). */
export function Reassure({ items, className = "" }: { items: { icon: IconName; text: string }[]; className?: string }) {
  return (
    <p className={`t-micro flex flex-wrap items-center gap-x-4 gap-y-1 text-muted ${className}`}>
      {items.map((it) => (
        <span key={it.text} className="inline-flex items-center gap-1.5"><Icon name={it.icon} size={14} />{it.text}</span>
      ))}
    </p>
  );
}

/** The quiet AI note on result screens (owner, 19 Dec: replaces the old entertainment line). */
export function Disclaimer({ className = "" }: { className?: string }) {
  return (
    <p className={`t-legal mt-10 text-center text-muted ${className}`}>
      AstroApocalypse is AI and can make mistakes. Please double-check important things.
    </p>
  );
}

/** Card section heading row with optional icon. */
export function CardTitle({ icon, children, aside }: { icon?: IconName; children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className="t-h4 flex items-center gap-2">{icon && <Icon name={icon} size={20} className="text-lime-400" />}{children}</h2>
      {aside}
    </div>
  );
}

/**
 * Landing layout for a feature page. Mobile order: hero → form → below. Desktop (12 col): hero + below in
 * cols 1–6, form card in cols 8–12 (sticky under the header).
 */
export function LandingGrid({ hero, form, below }: { hero: ReactNode; form: ReactNode; below?: ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-8 desk:grid-cols-12 desk:gap-x-10 desk:gap-y-12">
      <div className="desk:col-span-6 desk:row-start-1">{hero}</div>
      <div className="desk:col-span-5 desk:col-start-8 desk:row-span-2 desk:row-start-1">
        <div className="desk:sticky desk:top-[calc(var(--header-h)+24px)]">{form}</div>
      </div>
      {below && <div className="desk:col-span-6 desk:row-start-2">{below}</div>}
    </div>
  );
}

/** Free vs paid comparison, two short lists (≤ 4 each). */
export function FreeVsPaid({ free, paid, paidLabel }: { free: { icon: IconName; text: ReactNode }[]; paid: { icon: IconName; text: ReactNode }[]; paidLabel: ReactNode }) {
  return (
    <section aria-labelledby="fvp" className="rounded-md border border-subtle bg-surface-1 p-5 desk:rounded-lg desk:p-8">
      <h2 id="fvp" className="t-h3">Free first. Pay only if you want the rest.</h2>
      <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div>
          <p className="t-kicker mb-3 text-secondary" style={{ color: "var(--text-secondary)" }}>Free</p>
          <IconList items={free} />
        </div>
        <div>
          <p className="t-kicker mb-3">{paidLabel}</p>
          <IconList items={paid} tone="locked" />
        </div>
      </div>
    </section>
  );
}
