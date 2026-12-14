"use client";
/**
 * Real values for the compute log (design v3 §7.4): city coordinates + IANA zone from /city-geo.json (same GeoNames
 * rows the engine uses), the UTC offset on the birth date (browser tz database, historical offsets included), the
 * Julian day of the birth moment (12:00 local when the time is unknown, like the engine) and the Lahiri ayanamsa.
 * Nothing here is sent anywhere; it is only printed.
 */
import type { LogLine } from "@/components/instrument";
import type { FreeResult } from "./lib";
import type { Person } from "./flowStore";

type Geo = { tz: string[]; c: Record<string, [number, number, number]> };
let geoP: Promise<Geo | null> | null = null;
let geo: Geo | null = null;

/** Lazy, once; resolves null if the file can't be fetched (the log then skips the coordinates). */
export function loadGeo(): Promise<Geo | null> {
  geoP ??= fetch("/city-geo.json", { cache: "force-cache" })
    .then((r) => (r.ok ? (r.json() as Promise<Geo>) : null))
    .then((g) => (geo = g))
    .catch(() => { geoP = null; return null; });
  return geoP;
}

export type CityGeo = { lat: number; lon: number; tz: string };
export function cityGeo(id: number | undefined | null): CityGeo | null {
  if (!geo || id == null) return null;
  const r = geo.c[String(id)];
  return r ? { lat: r[0], lon: r[1], tz: geo.tz[r[2]] } : null;
}

export const fmtLat = (v: number, dp = 3) => `${Math.abs(v).toFixed(dp)}°${v >= 0 ? "N" : "S"}`;
export const fmtLon = (v: number, dp = 3) => `${Math.abs(v).toFixed(dp)}°${v >= 0 ? "E" : "W"}`;
export const fmtCoords = (g: CityGeo, dp = 3) => `${fmtLat(g.lat, dp)} ${fmtLon(g.lon, dp)}`;

/** Offset of `tz` from UTC at instant `ms`, in minutes (e.g. +330 for IST). */
export function tzOffsetMin(tz: string, ms: number): number {
  try {
    const part = new Intl.DateTimeFormat("en-US", { timeZone: tz, timeZoneName: "longOffset" })
      .formatToParts(new Date(ms)).find((p) => p.type === "timeZoneName")?.value ?? "GMT";
    const m = /GMT([+-])(\d{1,2})(?::?(\d{2}))?/.exec(part);
    if (!m) return 0;
    return (m[1] === "-" ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3] ?? 0));
  } catch { return 0; }
}
export const fmtOffset = (min: number) => `${min < 0 ? "−" : "+"}${String(Math.floor(Math.abs(min) / 60)).padStart(2, "0")}:${String(Math.abs(min) % 60).padStart(2, "0")}`;

/** UTC milliseconds of a local wall-clock time in `tz` (two-pass, DST-safe). */
export function localToUtc(dob: string, time: string | null, tz: string): number {
  const [y, mo, d] = dob.split("-").map(Number);
  const [h, mi] = (time ?? "12:00").split(":").map(Number);
  const wall = Date.UTC(y, mo - 1, d, h, mi);
  const o1 = tzOffsetMin(tz, wall - 0);
  const o2 = tzOffsetMin(tz, wall - o1 * 60_000);
  return wall - o2 * 60_000;
}
export const julianDay = (utcMs: number) => utcMs / 86_400_000 + 2440587.5;

/** Lahiri (Chitrapaksha) ayanamsa in degrees, linear fit to Swiss Ephemeris SIDM_LAHIRI 1940–2026 (< 0.5′ error). */
export const lahiri = (jd: number) => 23.857073 + (jd - 2451544.5) * 3.82434e-5;
export function dms(deg: number) {
  let d = Math.floor(deg), m = Math.round((deg - d) * 60);
  if (m === 60) { d += 1; m = 0; }
  return `${d}°${String(m).padStart(2, "0")}′`;
}

const shortCity = (label: string) => label.split(",")[0];

/** Lines available from the inputs alone (before the API answers). */
export function inputLines(a: Person, b: Person): LogLine[] {
  const lines: LogLine[] = [];
  const jds: number[] = [];
  for (const [k, p] of [["A", a], ["B", b]] as const) {
    const g = cityGeo(p.city?.id);
    if (g && p.dob) {
      const utc = localToUtc(p.dob, p.time, g.tz);
      const off = tzOffsetMin(g.tz, utc);
      lines.push({ k: `RESOLVE ${k}`, v: `${shortCity(p.city!.label)} ${fmtCoords(g)} ${fmtOffset(off)}`, status: "ok" });
      const jd = julianDay(utc);
      jds.push(jd);
      lines.push({ k: `JULIAN DAY ${k}`, v: `${jd.toFixed(4)}${p.time ? "" : " · noon, time unknown"}`, status: "ok" });
    } else if (p.city) {
      lines.push({ k: `RESOLVE ${k}`, v: `${shortCity(p.city.label)} · geonames ${p.city.id}`, status: "ok" });
    }
  }
  if (jds.length) lines.push({ k: "AYANAMSA", v: `Lahiri ${dms(lahiri(jds[0]))}${jds[1] != null ? ` / ${dms(lahiri(jds[1]))}` : ""}`, status: "ok" });
  else lines.push({ k: "AYANAMSA", v: "Lahiri (sidereal)", status: "ok" });
  return lines;
}

/** Engine lines: pending until the result arrives, then the real Moon placements. Never the score. */
export function resultLines(r: FreeResult | null): LogLine[] {
  if (!r) return [{ k: "EPHEMERIS", v: "Swiss Eph · 9 grahas × 2", status: "…" }];
  const [a, b] = r.people;
  return [
    { k: "EPHEMERIS", v: "Swiss Eph · 9 grahas × 2", status: "ok" },
    { k: "MOON A", v: `${a.moonRashi} · ${a.nakshatra}`, status: "ok" },
    { k: "MOON B", v: `${b.moonRashi} · ${b.nakshatra}`, status: "ok" },
    { k: "ASHTAKOOTA", v: "8/8 kootas · sealed", status: "ok" },
  ];
}

/** Rough time the ComputeLog needs to type `lines` (≈4ms/char + per-line overhead). */
export const typingMs = (lines: LogLine[]) => lines.reduce((t, l) => t + (l.k.length + l.v.length + 1) * 4 + 16, 0);
