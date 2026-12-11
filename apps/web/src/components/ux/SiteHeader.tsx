"use client";

import { useEffect, useRef, useState } from "react";
import Logo from "../Logo";
import { Icon } from "@/components/ds/Icon";
import { FEATURES } from "./features";

/** Sticky top bar: logo, "My checks" and a compact menu to every feature. */
export default function SiteHeader() {
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onClick = (e: MouseEvent) => { if (panel.current && !panel.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("mousedown", onClick); };
  }, [open]);

  return (
    <header className="sticky top-0 z-40 border-b border-bone/10 bg-ink/80 backdrop-blur-md">
      <div ref={panel} className="relative mx-auto flex max-w-md items-center justify-between px-4 py-1.5">
        <Logo inHeader />
        <nav className="flex items-center gap-1" aria-label="Main">
          <a href="/me" className="tap inline-flex items-center rounded-full px-3 text-sm font-semibold text-secondary hover:text-primary">My checks</a>
          <button type="button" aria-expanded={open} aria-controls="site-menu" aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((o) => !o)}
            className="grid h-11 w-11 place-items-center rounded-full bg-bone/10 text-lg">
            {open ? "✕" : "☰"}
          </button>
        </nav>
        {open && (
          <div id="site-menu" className="pop absolute inset-x-3 top-full mt-2 rounded-3xl border border-bone/15 bg-surface-2/95 p-2 shadow-elev-3 backdrop-blur-xl">
            <ul className="grid grid-cols-2 gap-1">
              {FEATURES.map((f) => (
                <li key={f.href}>
                  <a href={f.href} onClick={() => setOpen(false)} className="flex min-h-14 items-center gap-2 rounded-2xl px-3 py-2 hover:bg-bone/10">
                    <Icon name={f.icon} size={20} className="text-lime-400" />
                    <span className="leading-tight">
                      <span className="block text-sm font-bold">{f.title}</span>
                      <span className="block text-[11px] text-muted">{f.tag}</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
            <a href="/me" onClick={() => setOpen(false)} className="mt-1 flex min-h-12 items-center justify-center rounded-2xl bg-bone/5 text-sm font-semibold">My checks · wallet · coins</a>
          </div>
        )}
      </div>
    </header>
  );
}
