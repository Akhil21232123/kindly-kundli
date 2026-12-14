"use client";
/**
 * Site header (PRD 01 §3.1 / AC-1..4, PRD 02 §3.1 / §4.2, design v3 §5).
 * 56px paper bar with a 1px ink bottom rule (48px after scrolling 120px mobile / 80px desktop). Left: the Saturn
 * line mark + ASTROAPOCALYPSE (Archivo wdth 75 / 800 caps). Mobile: "My checks" (mono caps, 48px hit) + menu button
 * opening a bottom-sheet menu from MENU (56px numbered rows with mono prices). Desktop (≥ 1024): inline mono-caps nav
 * (underline draws left→right, price tooltip after 400ms), "My checks", header CTA slot from useHeaderCta().
 * The outer box keeps its height so shrinking never shifts content (CLS 0).
 */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { track } from "@/lib/analytics";
import { MENU } from "@/lib/pricing";
import { BottomSheet } from "./BottomSheet";
import { Button } from "./Button";
import { useHeaderCta } from "./headerCta";
import { Icon } from "./Icon";
import { MascotMark } from "./Mascot";
import { Tooltip } from "./Tooltip";
import { Wordmark } from "./Wordmark";

const isCurrent = (href: string, path: string | null) => (path && !href.includes("#") && href === path ? "page" as const : undefined);

function NavLinks({ path }: { path: string | null }) {
  return (
    <ul>
      {MENU.map((m) => (
        <li key={m.href}>
          <Tooltip content={m.price}>
            <Link href={m.href} className="ds-navlink" aria-current={isCurrent(m.href, path)} onClick={() => track("nav_click", { item: m.name })}>{m.name}</Link>
          </Tooltip>
        </li>
      ))}
    </ul>
  );
}
/** usePathname suspends on dynamic routes under cacheComponents, so it lives behind Suspense. */
function NavLinksCurrent() { return <NavLinks path={usePathname()} />; }

export function SiteHeader() {
  const [compact, setCompact] = useState(false);
  const [menu, setMenu] = useState(false);
  const { cta } = useHeaderCta();
  // Keep the last CTA rendered while it fades out (state, not a ref, so render stays pure).
  const [lastCta, setLastCta] = useState(cta);
  if (cta && cta !== lastCta) setLastCta(cta);
  const shownCta = cta ?? lastCta;

  useEffect(() => {
    let raf = 0;
    const on = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => setCompact(window.scrollY > (window.innerWidth >= 1024 ? 80 : 120)));
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on, { passive: true });
    return () => { cancelAnimationFrame(raf); window.removeEventListener("scroll", on); window.removeEventListener("resize", on); };
  }, []);
  return (
    <header className={`ds-header${compact ? " is-compact" : ""}`}>
      <div className="ds-header__bar">
        <div className="ds-header__in">
          <Link href="/" className="ds-header__brand" aria-label="AstroApocalypse home">
            <MascotMark size={28} className="ds-header__mark ds-only-mobile" />
            <MascotMark size={32} className="ds-header__mark ds-only-desktop" />
            <Wordmark />
          </Link>

          <nav aria-label="Products" className="ds-header__nav ds-only-desktop">
            <Suspense fallback={<NavLinks path={null} />}><NavLinksCurrent /></Suspense>
          </nav>

          <div className="ds-header__right">
            <Link href="/me" className="ds-header__mine">My checks</Link>
            <div className={`ds-header__cta ds-only-desktop${cta ? " is-on" : ""}`} aria-hidden={!cta || undefined} inert={!cta}>
              {shownCta && (
                <Button size="S" variant={shownCta.variant === "secondary" ? "secondary" : "primary"} href={shownCta.href}
                  onClick={shownCta.href ? undefined : () => shownCta.onClick?.()} className="ds-header__ctabtn">
                  {shownCta.label}
                </Button>
              )}
            </div>
            <button type="button" className="ds-iconbtn ds-header__menu ds-only-mobile" aria-label="Menu" aria-haspopup="dialog" aria-expanded={menu}
              onClick={() => setMenu(true)}>
              <Icon name="menu" size={20} />
            </button>
          </div>
        </div>
      </div>

      <BottomSheet open={menu} onClose={() => setMenu(false)} title="Menu">
        <nav aria-label="Products">
          <ul className="ds-menu">
            {MENU.map((m) => (
              <li key={m.href}>
                <Link href={m.href} className="ds-menu__row" onClick={() => { track("nav_click", { item: m.name }); setMenu(false); }}>
                  <span className="ds-menu__name">{m.name}</span>
                  <span className="ds-pill">{m.price}</span>
                </Link>
              </li>
            ))}
            <li>
              <Link href="/me" className="ds-menu__row" onClick={() => setMenu(false)}>
                <span className="ds-menu__name">My checks</span>
                <Icon name="chevron" size={20} className="ds-menu__chev" />
              </Link>
            </li>
          </ul>
        </nav>
      </BottomSheet>
    </header>
  );
}
export default SiteHeader;
