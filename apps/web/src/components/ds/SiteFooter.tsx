/**
 * Site footer (PRD 01 §3.8, PRD 02 D10, design v3 §5): an inverted ink colophon. Brand row (Saturn mark + wordmark),
 * then mono columns: Products (name · price) · Company · Legal · Trust; the "For entertainment only" line; and a
 * colophon line "Computed with Swiss Ephemeris · Lahiri ayanamsa · build {sha}". Every link row is ≥ 40px tall
 * (48px hit areas on mobile via the row height + gap).
 * `data-site-footer` lets the StickyBar hide when the footer is ≥ 30% visible. Server component.
 */
import Link from "next/link";
import { MENU } from "@/lib/pricing";
import { SaturnMark } from "@/components/instrument/SaturnMark";
import { Wordmark } from "./Wordmark";

export const GRIEVANCE_EMAIL = process.env.NEXT_PUBLIC_GRIEVANCE_EMAIL || "hello@astroapocalypse.com";
export const DISCLAIMER = "For entertainment only. Not advice on health, money, relationships or marriage.";
const BUILD = (process.env.VERCEL_GIT_COMMIT_SHA || process.env.NEXT_PUBLIC_BUILD_SHA || "local").slice(0, 7);

const LEGAL = [
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/refunds", label: "Refunds" },
];

export function SiteFooter() {
  const mail = `mailto:${GRIEVANCE_EMAIL}`;
  return (
    <footer className="ds-footer" data-site-footer="">
      <div className="ds-footer__in">
        <div className="ds-footer__brand">
          <SaturnMark size={28} tone="paper" />
          <Wordmark className="ds-footer__word" />
          <p className="ds-footer__tag">Real astrology logic.<br className="ds-only-mobile" /> Unreal fun.</p>
        </div>

        <div className="ds-footer__cols">
          <nav aria-label="Products" className="ds-footer__col--products">
            <h2 className="ds-footer__h">Products</h2>
            <ul>{MENU.map((m) => <li key={m.href}><Link href={m.href}>{m.name}</Link><span className="ds-footer__price">{m.price}</span></li>)}</ul>
          </nav>
          <div>
            <h2 className="ds-footer__h">Company</h2>
            <ul>
              <li><Link href="/about">About</Link></li>
              <li><Link href="/how-we-calculate">How we calculate</Link></li>
              <li><a href={mail}>Contact</a></li>
            </ul>
          </div>
          <nav aria-label="Legal">
            <h2 className="ds-footer__h">Legal</h2>
            <ul>{LEGAL.map((l) => <li key={l.href}><Link href={l.href}>{l.label}</Link></li>)}</ul>
          </nav>
          <div className="ds-footer__col--trust">
            <h2 className="ds-footer__h">Trust</h2>
            <ul className="ds-footer__trust">
              <li><span>MAIL</span><span>Grievances: <a href={mail}>{GRIEVANCE_EMAIL}</a></span></li>
              <li><span>PAY</span><span>Payments by Razorpay · UPI · cards</span></li>
              <li><span>DATA</span><span>Birth details auto-delete in 30 days</span></li>
            </ul>
          </div>
        </div>

        <div className="ds-footer__base">
          <p className="ds-footer__disc">{DISCLAIMER}</p>
          <p className="ds-footer__meta">
            <span>Computed with Swiss Ephemeris · Lahiri ayanamsa · build {BUILD}</span>
            <span>© AstroApocalypse · Made in India · astroapocalypse.com</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
export default SiteFooter;
