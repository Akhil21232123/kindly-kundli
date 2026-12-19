"use client";
/**
 * Phone bottom bar (owner, 19 Dec: parents and neighbours couldn't find their way around): the five things people
 * come for, always one tap away, with words under the icons. Hidden from 1024px, where the top bar shows them.
 */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { OPEN_MENU_EVENT } from "./FilmHeader";

const I = {
  home: <path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  chart: <><rect x="3.5" y="3.5" width="17" height="17" rx="1" /><path d="M3.5 3.5l17 17M20.5 3.5l-17 17M12 3.5L3.5 12 12 20.5 20.5 12z" /></>,
  match: <><circle cx="9" cy="12" r="5.5" /><circle cx="15" cy="12" r="5.5" /></>,
  day: <><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" /></>,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
};
const Icon = ({ k }: { k: keyof typeof I }) => (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{I[k]}</svg>
);

const ITEMS = [
  { href: "/", label: "Home", k: "home" as const, on: (p: string) => p === "/" },
  { href: "/chart", label: "My Kundli", k: "chart" as const, on: (p: string) => p.startsWith("/id/") },
  { href: "/check", label: "Match", k: "match" as const, on: (p: string) => p.startsWith("/check") || p.startsWith("/v/") },
  { href: "/daily", label: "Today", k: "day" as const, on: (p: string) => p.startsWith("/daily") },
];

export function BottomNav() {
  const path = usePathname();
  return (
    <nav className="bn" aria-label="Quick links">
      {ITEMS.map((n) => (
        <Link key={n.href} href={n.href} className="bn-i" aria-current={n.on(path) ? "page" : undefined}><Icon k={n.k} /><span>{n.label}</span></Link>
      ))}
      <button type="button" className="bn-i" onClick={() => window.dispatchEvent(new Event(OPEN_MENU_EVENT))}><Icon k="menu" /><span>More</span></button>
    </nav>
  );
}
