"use client";
/**
 * S1 (PRD 01 §3.2) + D1 (PRD 02 §3.2): one hero, responsive. One Mascot instance (the page's only animated one).
 * Mobile: mascot 176 (152 @360, 192 @430) → kicker → H1 → subhead → primary CTA (#hero-cta, top ≈ Y600) →
 *   reassurance → scroll cue. Eyes rest on the CTA.
 * Desktop: 12-col split. Left (cols 1–7): mascot 360 (320 @1280, 280 @1024/short) + speech bubble, kicker, H1 64,
 *   subhead, ghost "See a sample report". Right (cols 8–12): #check-card with CheckFlow hero-card.
 *   Eyes rest on the form CTA; mascot switches to "listening" and meteors pause while a form field has focus.
 * Scroll (PRD 03 §4.2): stars ×0.2, meteors ×0.5, mascot ×0.85 (max 40px mobile / 80px desktop), mascot scales
 *   to 0.92 and fades to 0.6 over 40–100% of the hero. transform/opacity only; off under reduced motion.
 */
import { useEffect, useRef, useState } from "react";
import { Button, Icon, Mascot, useIsDesktop, useReducedMotion, prefersLowData } from "@/components/ds";
import { BUBBLE, HERO_CTA, KICKER, REASSURANCE, SUBHEAD_LINES } from "./data";
import { CheckSlot } from "./CheckSlot";
import { goToCheck, scrollToId } from "./nav";

export function Hero() {
  const hero = useRef<HTMLElement>(null);
  const cta = useRef<HTMLButtonElement>(null);
  const gaze = useRef<HTMLElement | null>(null);
  const desktop = useIsDesktop();
  const reduced = useReducedMotion();
  const [typing, setTyping] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  // Save-Data / 2G: meteors off (PRD 01 §6.3, AC-52); the mascot already stays static via prefersLowData()
  useEffect(() => { if (prefersLowData()) document.documentElement.dataset.lowdata = "1"; }, []);

  // gaze target: mobile → hero CTA; desktop → the form card's primary button (re-resolved as CheckFlow renders)
  useEffect(() => {
    const card = document.getElementById("check-card");
    const resolve = () => {
      gaze.current = desktop
        ? (card?.querySelector<HTMLElement>(".ds-btn--primary, button[type=submit]") ?? card)
        : cta.current;
    };
    resolve();
    if (!desktop || !card) return;
    const mo = new MutationObserver(resolve);
    mo.observe(card, { childList: true, subtree: true });
    return () => mo.disconnect();
  }, [desktop]);

  // desktop: "listening" pose + paused meteors while the form has focus (PRD 02 AC-10)
  useEffect(() => {
    const card = document.getElementById("check-card");
    if (!card) return;
    const isField = (t: EventTarget | null) => t instanceof HTMLElement && t.matches("input, select, textarea");
    const on = (e: FocusEvent) => { if (isField(e.target)) setTyping(true); };
    const off = (e: FocusEvent) => { if (!card.contains(e.relatedTarget as Node | null) || !isField(e.relatedTarget)) setTyping(false); };
    card.addEventListener("focusin", on);
    card.addEventListener("focusout", off);
    return () => { card.removeEventListener("focusin", on); card.removeEventListener("focusout", off); };
  }, []);

  // scroll-linked parallax + mascot exit + scroll cue
  useEffect(() => {
    const el = hero.current;
    if (!el) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const y = Math.max(0, window.scrollY);
      if (y > 4) setScrolled(true);
      if (reduced) return;
      const h = el.offsetHeight || 1;
      if (y > h + 200) return;
      const max = window.innerWidth >= 1024 ? 80 : 40;
      const p = Math.min(1, Math.max(0, (y / h - 0.4) / 0.6));
      el.style.setProperty("--py-sky", `${Math.min(max, y * 0.8).toFixed(1)}px`);
      el.style.setProperty("--py-met", `${Math.min(max, y * 0.5).toFixed(1)}px`);
      el.style.setProperty("--py-mascot", `${Math.min(max, y * 0.15).toFixed(1)}px`);
      el.style.setProperty("--m-scale", (1 - 0.08 * p).toFixed(3));
      el.style.setProperty("--m-op", (1 - 0.4 * p).toFixed(3));
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", on, { passive: true });
    return () => { cancelAnimationFrame(raf); window.removeEventListener("scroll", on); };
  }, [reduced]);

  return (
    <section ref={hero} className={`hm-hero${typing ? " is-typing" : ""}`} aria-labelledby="hero-h1">
      <div className="hm-sky" aria-hidden="true" />
      <div className="hm-wrap hm-hero__grid">
        <div className="hm-hero__copy">
          <div className="hm-stage">
            <div className="hm-meteors" aria-hidden="true"><i /><i /><i /><i /></div>
            <div className="hm-stage__mascot">
              {/* the crop box trims only the transparent margins of the 512 artboard, so the H1 stays the LCP element */}
              <div className="hm-crop">
                <Mascot pose="hero" size={176} gazeAt={gaze} isTyping={typing} className="hm-mascot" />
              </div>
            </div>
            <Bubble />
          </div>
          <p className="hm-kicker">{KICKER}</p>
          <h1 id="hero-h1" className="hm-h1">
            Kindly check your <span className="hm-accent">kundli</span> before you text back.
          </h1>
          {/* two block-level sentences: reads as a beat, and keeps the H1 the largest text block (LCP) */}
          <p className="hm-sub">{SUBHEAD_LINES.map((l) => <span key={l}>{l}</span>)}</p>

          <div className="hm-hero__cta">
            <Button id="hero-cta" ref={cta} block onClick={() => goToCheck({ hero: true })}>{HERO_CTA}</Button>
          </div>
          <div className="hm-hero__sec">
            <Button variant="secondary" iconRight="arrow-right" onClick={() => scrollToId("samples")}>See a sample report</Button>
          </div>
          <ul className="hm-reassure" aria-label="No login, no card, result in 30 seconds">
            {REASSURANCE.map((r) => (
              <li key={r.text}><Icon name={r.icon} size={14} />{r.text}</li>
            ))}
          </ul>
        </div>

        <div className="hm-hero__card">
          <svg className="hm-orbit" viewBox="0 0 400 300" aria-hidden="true" preserveAspectRatio="none">
            <path d="M0 260 C 120 300, 300 220, 400 40" />
          </svg>
          <div id="check-card" className="hm-checkcard">
            <CheckSlot variant="hero-card" />
          </div>
        </div>
      </div>
      <span className={`hm-cue${scrolled ? " is-gone" : ""}`} aria-hidden="true"><Icon name="chevron" size={24} /></span>
    </section>
  );
}

/** Desktop speech bubble: cycles every 3.5s, pauses on hover/focus; reduced motion shows all lines. */
function Bubble() {
  const reduced = useReducedMotion();
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (reduced || paused) return;
    const t = window.setInterval(() => setI((n) => (n + 1) % BUBBLE.length), 3500);
    return () => clearInterval(t);
  }, [reduced, paused]);
  return (
    <div className="hm-bubble" tabIndex={0} aria-label={`Chill Shani says: ${BUBBLE.join(" ")}`}
      onPointerEnter={() => setPaused(true)} onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      {reduced && paused ? (
        <ul aria-hidden="true">{BUBBLE.map((l) => <li key={l}>{l}</li>)}</ul>
      ) : (
        <span key={i} className="hm-bubble__line" aria-hidden="true">{BUBBLE[i]}</span>
      )}
    </div>
  );
}
