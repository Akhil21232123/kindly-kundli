"use client";
/**
 * Today's sidereal positions for the home page (GET /api/sky, Swiss Ephemeris + Lahiri, CDN-cached 10 min).
 * One fetch per page load shared by every dial and readout. Nothing is read during prerender: the fetch and the
 * clock start after mount, so the static shell has no time-dependent output.
 */
import { useEffect, useState } from "react";
import type { Body } from "@/components/instrument";

type Sky = { bodies: Body[]; at: string } | null;
let pending: Promise<Sky> | null = null;
let cached: Sky = null;

function load(): Promise<Sky> {
  pending ??= fetch("/api/sky")
    .then((r) => (r.ok ? r.json() : null))
    .then((j: { bodies?: Body[]; at?: string } | null) => (cached = j?.bodies?.length ? { bodies: j.bodies, at: j.at ?? "" } : null))
    .catch(() => { pending = null; return null; });
  return pending;
}

/** bodies stay null until the data arrives (dials draw empty, readouts show dashes). */
export function useSky(): Sky {
  const [sky, setSky] = useState<Sky>(cached);
  useEffect(() => {
    let live = true;
    if (!cached) load().then((s) => { if (live) setSky(s); });
    return () => { live = false; };
  }, []);
  return sky;
}

const MON = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
/** "11 DEC 2026 · 18:42 IST" for a Date, in India time. */
export function istStamp(d: Date): string {
  const t = new Date(d.getTime() + (330 + d.getTimezoneOffset()) * 60000);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(t.getDate())} ${MON[t.getMonth()]} ${t.getFullYear()} · ${p(t.getHours())}:${p(t.getMinutes())} IST`;
}

/** The current IST stamp, set after mount and refreshed every 20s (null during prerender and hydration). */
export function useIstClock(): string | null {
  const [s, setS] = useState<string | null>(null);
  useEffect(() => {
    const tick = () => setS(istStamp(new Date()));
    tick();
    const id = window.setInterval(tick, 20000);
    return () => clearInterval(id);
  }, []);
  return s;
}
