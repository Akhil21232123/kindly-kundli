/**
 * Site footer (PRD 01 §3.8, PRD 02 D10). Mobile: sleeping mascot 48px, disclaimer, Privacy · Terms · Refunds ·
 * Contact (48px each), grievance email, "© AstroApocalypse · Made in India", domain.
 * Desktop: 4 columns — Products · Company · Legal · Trust — + the disclaimer line. Mascot 64px.
 * `data-site-footer` lets the StickyBar hide when the footer is ≥ 30% visible. Server component.
 */
import Link from "next/link";
import { MENU } from "@/lib/pricing";
import { Icon } from "./Icon";
import { Mascot } from "./Mascot";
import { Wordmark } from "./Wordmark";

export const GRIEVANCE_EMAIL = process.env.NEXT_PUBLIC_GRIEVANCE_EMAIL || "hello@astroapocalypse.com";
export const DISCLAIMER = "For entertainment only. Not advice on health, money, relationships or marriage.";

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
          <Mascot pose="sleep" size={48} animated={false} decorative className="ds-only-mobile" />
          <Mascot pose="sleep" size={64} animated={false} decorative className="ds-only-desktop" />
          <div>
            <Wordmark className="ds-footer__word" />
            <p className="ds-footer__tag">Real astrology logic. Unreal fun.</p>
          </div>
        </div>

        <div className="ds-footer__cols ds-only-desktop">
          <div>
            <h2 className="ds-footer__h">Products</h2>
            <ul>{MENU.map((m) => <li key={m.href}><Link href={m.href}>{m.name}</Link> <span className="ds-footer__price">{m.price}</span></li>)}</ul>
          </div>
          <div>
            <h2 className="ds-footer__h">Company</h2>
            <ul>
              <li><Link href="/about">About</Link></li>
              <li><Link href="/how-we-calculate">How we calculate</Link></li>
              <li><a href={mail}>Contact</a></li>
            </ul>
          </div>
          <div>
            <h2 className="ds-footer__h">Legal</h2>
            <ul>{LEGAL.map((l) => <li key={l.href}><Link href={l.href}>{l.label}</Link></li>)}</ul>
          </div>
          <div>
            <h2 className="ds-footer__h">Trust</h2>
            <ul className="ds-footer__trust">
              <li><Icon name="mail" size={18} /><span>Grievances: <a href={mail}>{GRIEVANCE_EMAIL}</a></span></li>
              <li><Icon name="lock" size={18} /><span>Payments by Razorpay</span></li>
              <li><Icon name="shield" size={18} /><span>Birth details auto-delete in 30 days</span></li>
            </ul>
          </div>
        </div>

        <nav aria-label="Legal" className="ds-footer__links ds-only-mobile">
          {LEGAL.map((l) => <Link key={l.href} href={l.href}>{l.label}</Link>)}
          <a href={mail}>Contact</a>
        </nav>

        <p className="ds-footer__disc">{DISCLAIMER}</p>
        <p className="ds-footer__meta">
          <span className="ds-only-mobile">Grievances: <a href={mail}>{GRIEVANCE_EMAIL}</a><br /></span>
          © AstroApocalypse · Made in India · <span className="t-mono-inline">astroapocalypse.com</span>
        </p>
      </div>
    </footer>
  );
}
export default SiteFooter;
