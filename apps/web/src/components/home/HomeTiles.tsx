"use client";
/**
 * The first thing on the home page (owner, 19 Dec: visitors "don't know what this is about"): six plain choices, each
 * saying what it does and whether it costs anything. "Make my kundli" opens the birth form in place.
 */
import Link from "next/link";
import type { ReactNode } from "react";
import { OPEN_FORM_EVENT } from "./events";

const svg = (d: ReactNode) => <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">{d}</svg>;
const ICON = {
  kundli: svg(<><rect x="3.5" y="3.5" width="17" height="17" rx="1" /><path d="M3.5 3.5l17 17M20.5 3.5l-17 17M12 3.5L3.5 12 12 20.5 20.5 12z" /></>),
  match: svg(<><circle cx="9" cy="12" r="5.5" /><circle cx="15" cy="12" r="5.5" /></>),
  year: svg(<><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>),
  day: svg(<><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" /></>),
  ask: svg(<path d="M4 5.5h16v10H9l-5 4z" />),
  num: svg(<path d="M9 4L7 20M17 4l-2 16M4.5 9h15M3.5 15h15" />),
};

export type HomeTile = { k: keyof typeof ICON; title: string; line: string; badge: "Try now" | "Free to use"; price: string; href: string | null };

export function HomeTiles({ tiles }: { tiles: HomeTile[] }) {
  return (
    <ul className="ht" aria-label="What would you like to do?">
      {tiles.map((x) => {
        const body = <>
          <span className="ht-i">{ICON[x.k]}</span>
          <span className="ht-b" data-free={x.badge === "Free to use" || undefined}>{x.badge}</span>
          <span className="ht-t">{x.title}</span>
          <span className="ht-l">{x.line}</span>
          <span className="ht-p">{x.price}</span>
        </>;
        return (
          <li key={x.title}>
            {x.href ? <Link href={x.href} className="ht-a">{body}</Link>
              : <button type="button" className="ht-a" onClick={() => window.dispatchEvent(new Event(OPEN_FORM_EVENT))}>{body}</button>}
          </li>
        );
      })}
    </ul>
  );
}
