"use client";
/**
 * Home: the four things the site does, as a swipeable deck (scroll-snap, so touch, trackpad and keyboard all work
 * natively). Cards tilt and dim by their distance from centre (one rAF per scroll, written to a CSS var, no React
 * render per frame). It nudges itself along every few seconds until the visitor touches it; reduced motion: no tilt,
 * no autoplay. Each card's little animation only runs while that card is the centred one and the deck is on screen.
 */
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { OPEN_FORM_EVENT } from "./events";

export type Service = {
  key: "id" | "match" | "year" | "daily";
  deva: string; name: string; short: string; line: string; points: string[]; free: string; paid: string | null; cta: string; href: string | null;
};

/** What's free and what's paid, as two short lines (both deck and orbit panels). */
/** A tap anywhere on a service card (not on its own link or button) does what its CTA does: the whole card is the target. */
export function cardTap(e: React.MouseEvent<HTMLElement>) {
  if ((e.target as Element).closest("a, button")) return;
  (e.currentTarget.querySelector(".po-cta, .sd-cta") as HTMLElement | null)?.click();
}

export function PriceRows({ s, className }: { s: Service; className: string }) {
  return (
    <dl className={className}>
      <div><dt>Free</dt><dd>{s.free}</dd></div>
      {s.paid && <div><dt>Full</dt><dd>{s.paid}</dd></div>}
    </dl>
  );
}

const r2 = (n: number) => Math.round(n * 100) / 100; // same string on server and client (no hydration drift)

const ART: Record<Service["key"], ReactNode> = {
  id: (
    <svg viewBox="0 0 200 140" aria-hidden className="sd-art sd-art--id">
      <g className="sd-orbit"><circle cx="100" cy="70" r="52" className="sd-ring" />{[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={r2(100 + 52 * Math.cos((a * Math.PI) / 180))} cy={r2(70 + 52 * Math.sin((a * Math.PI) / 180))} r={a === 0 ? 3.2 : 1.8} className="sd-star" />)}</g>
      <path d="M112 38a34 34 0 1 0 0 64a27 27 0 1 1 0-64z" className="sd-moon" />
    </svg>
  ),
  match: (
    <svg viewBox="0 0 200 140" aria-hidden className="sd-art sd-art--match">
      <circle cx="100" cy="70" r="46" className="sd-ring" />
      <g className="sd-a"><circle cx="54" cy="70" r="9" className="sd-bone" /></g>
      <g className="sd-b"><circle cx="146" cy="70" r="9" className="sd-brass" /></g>
      <text x="100" y="78" textAnchor="middle" className="sd-seal">?</text>
      <text x="100" y="98" textAnchor="middle" className="sd-of">/36</text>
    </svg>
  ),
  year: (
    <svg viewBox="0 0 200 140" aria-hidden className="sd-art sd-art--year">
      {Array.from({ length: 12 }, (_, i) => {
        const a = ((i * 30 - 90) * Math.PI) / 180, R1 = 38, R2 = 54;
        return <line key={i} x1={r2(100 + R1 * Math.cos(a))} y1={r2(70 + R1 * Math.sin(a))} x2={r2(100 + R2 * Math.cos(a))} y2={r2(70 + R2 * Math.sin(a))} className="sd-month" style={{ animationDelay: `${i * 0.25}s` }} />;
      })}
      <text x="100" y="78" textAnchor="middle" className="sd-yr">2027</text>
    </svg>
  ),
  daily: (
    <svg viewBox="0 0 200 140" aria-hidden className="sd-art sd-art--daily">
      <path d="M40 104a60 60 0 0 1 120 0" className="sd-track" />
      <path d="M40 104a60 60 0 0 1 120 0" className="sd-fill" pathLength={100} />
      <g className="sd-needle"><line x1="100" y1="104" x2="100" y2="56" /><circle cx="100" cy="104" r="5" /></g>
    </svg>
  ),
};

export function ServiceDeck({ services }: { services: Service[] }) {
  const rail = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [visible, setVisible] = useState(false);
  const touched = useRef(false);

  const paint = useCallback(() => {
    const el = rail.current; if (!el) return;
    const mid = el.scrollLeft + el.clientWidth / 2;
    let best = 0, bestD = Infinity;
    Array.from(el.children).forEach((c, i) => {
      const card = c as HTMLElement;
      const d = (card.offsetLeft + card.offsetWidth / 2 - mid) / card.offsetWidth;
      card.style.setProperty("--p", Math.max(-1.4, Math.min(1.4, d)).toFixed(3));
      card.style.setProperty("--a", Math.min(1, Math.abs(d)).toFixed(3)); // |p| in JS: CSS abs() is too new for older Android
      if (Math.abs(d) < bestD) { bestD = Math.abs(d); best = i; }
    });
    setActive(best);
  }, []);

  useEffect(() => {
    const el = rail.current; if (!el) return;
    let raf = 0;
    const onScroll = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(paint); };
    paint();
    el.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    const stop = () => { touched.current = true; };
    el.addEventListener("pointerdown", stop); el.addEventListener("wheel", stop, { passive: true }); el.addEventListener("focusin", stop);
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    return () => { cancelAnimationFrame(raf); el.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); io.disconnect();
      el.removeEventListener("pointerdown", stop); el.removeEventListener("wheel", stop); el.removeEventListener("focusin", stop); };
  }, [paint]);

  const go = useCallback((i: number) => {
    const el = rail.current; if (!el) return;
    const card = el.children[(i + services.length) % services.length] as HTMLElement;
    el.scrollTo({ left: card.offsetLeft - (el.clientWidth - card.offsetWidth) / 2, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [services.length]);

  // gentle autoplay while on screen, until the first touch
  useEffect(() => {
    if (!visible || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => { if (!touched.current && document.visibilityState === "visible") go(active + 1); }, 4200);
    return () => clearInterval(t);
  }, [visible, active, go]);

  return (
    <div className="sd" data-visible={visible || undefined}>
      <div className="sd-rail" ref={rail} role="list" aria-label="What AstroApocalypse does">
        {services.map((s, i) => (
          <article key={s.key} onClick={i === active ? cardTap : undefined} role="listitem" className={`sd-card sd-card--${s.key}`} data-on={i === active || undefined} aria-label={s.name}>
            <div className="sd-visual">{ART[s.key]}</div>
            <p className="sd-deva" lang="hi">{s.deva}</p>
            <h3 className="sd-name">{s.name}</h3>
            <p className="sd-line">{s.line}</p>
            <ul className="sd-points">{s.points.map((p) => <li key={p}>{p}</li>)}</ul>
            <PriceRows s={s} className="sd-price" />
            <div className="sd-foot">
              {s.href
                ? <Link href={s.href} className="sd-cta" tabIndex={i === active ? 0 : -1}>{s.cta} <span aria-hidden>→</span></Link>
                : <button type="button" className="sd-cta" tabIndex={i === active ? 0 : -1} onClick={() => window.dispatchEvent(new Event(OPEN_FORM_EVENT))}>{s.cta} <span aria-hidden>→</span></button>}
            </div>
          </article>
        ))}
      </div>
      <div className="sd-nav">
        <button type="button" className="sd-arrow" aria-label="Previous" onClick={() => { touched.current = true; go(active - 1); }}>←</button>
        <div className="sd-dots" role="tablist" aria-label="Choose a service">
          {services.map((s, i) => (
            <button key={s.key} type="button" role="tab" aria-selected={i === active} aria-label={s.name} className="sd-dot" onClick={() => { touched.current = true; go(i); }}>
              <span className="sd-dot__fill" key={i === active && !touched.current ? `${active}-run` : "idle"} data-run={(i === active && visible && !touched.current) || undefined} />
            </button>
          ))}
        </div>
        <button type="button" className="sd-arrow" aria-label="Next" onClick={() => { touched.current = true; go(active + 1); }}>→</button>
      </div>
    </div>
  );
}
