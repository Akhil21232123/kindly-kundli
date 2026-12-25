import "server-only";
import { indianText } from "./indian";
/**
 * Cosmic ID ("Rashi Patra"): one person's chart + their real birth sky. Public views carry NO birth date, time or
 * city (docs/design-v4.md §6); only the creator's browser (anon cookie) gets them, for the rewind.
 */
import { q } from "./db";
import type { ChartV2 } from "./engine-types";
import { shortId } from "./server";
import { PUBLIC_AYANAMSA, publicSky } from "./sky-privacy";
import { ERA, GANA_HI, GRAHA_HI, NAK_DEVA, NAK_TITLE, YONI_HI } from "./copy/id-lines";
import { idFacts, type IdFact } from "./writer/id-facts";
import { aiAvailable } from "./writer/ai";
import { cachedReading } from "./writer/id";
import { jyotishWords } from "./writer/facts";

const BASE = (process.env.ASTRO_SERVICE_URL?.trim() || (process.env.VERCEL ? "https://kindly-kundli-production.up.railway.app" : "http://127.0.0.1:8000"));
const SECRET = process.env.ASTRO_SERVICE_SECRET ?? "dev-secret";

export type BirthIn = { birth_date: string; birth_time: string | null; place_id: number };
export type CosmicInput = BirthIn & { place_name?: string };
export type CosmicRow = {
  id: string; anon_id: string; nick: string; input: CosmicInput | Record<string, never>; chart: ChartV2;
  copy: { reading?: string; ai: boolean; aiError?: string } | null; from_id: string | null; created_at: string;
  /** Kundli in detail bought (migration 0020) */
  paid?: boolean;
};

export class EngineError extends Error {
  status: number; detail: string;
  constructor(status: number, detail: string) { super(`astro ${status}: ${detail}`); this.status = status; this.detail = detail; }
}
export async function engine<T>(path: string, body: unknown, timeoutMs = 5000): Promise<T> {
  const res = await fetch(BASE + path, {
    method: "POST", body: JSON.stringify(body), cache: "no-store", signal: AbortSignal.timeout(timeoutMs),
    headers: { "content-type": "application/json", "x-service-secret": SECRET },
  });
  if (!res.ok) throw new EngineError(res.status, await res.text());
  return res.json() as Promise<T>;
}

export async function createCosmicId(input: CosmicInput, nick: string, anon: string, fromId: string | null): Promise<CosmicRow> {
  const chart = await engine<ChartV2>("/v2/chart", { birth_date: input.birth_date, birth_time: input.birth_time, place_id: input.place_id });
  const id = shortId(8);
  const rows = await q<CosmicRow>(
    `insert into cosmic_ids(id, anon_id, nick, input, chart, from_id) values ($1,$2,$3,$4,$5,$6) returning *`,
    [id, anon, nick, input, chart, fromId]);
  return rows[0];
}

export async function getCosmicId(id: string): Promise<CosmicRow | null> {
  const rows = await q<CosmicRow>(`select * from cosmic_ids where id=$1`, [id]);
  return rows[0] ?? null;
}

/** A sky this person made (their own, or someone they added), for "whose 2027 / whose day" pickers. Nicknames only. */
export type MySky = { id: string; nick: string; rashi: string; nakshatra: string; moon: number; nak: number; own: boolean; yearId: string | null };

/** This phone's skies (anon cookie) plus the signed-in account's, newest first; one row per person (nick + nakshatra). */
/**
 * Saved skies to pick from. Only for a signed-in person (owner, 19 Dec): a guest always types the details first (the
 * same details open the same sky again, see /api/id), and saved readings live under "My profile", behind sign-in.
 */
export async function listMySkies(anon: string | null, userId: string | null = null, limit = 12): Promise<MySky[]> {
  if (!userId) return [];
  const rows = await q<MySky>(
    `select c.id, c.nick, c.chart->'moon'->>'rashi' as rashi, c.chart->'moon'->>'nakshatra' as nakshatra,
            (c.chart->'moon'->>'sign_index')::int as moon, (c.chart->'moon'->>'nakshatra_index')::int as nak, c.from_id is null as own,
            (select y.id from years y where y.cosmic_id = c.id and y.anon_id = c.anon_id order by y.created_at desc limit 1) as "yearId"
       from cosmic_ids c where c.anon_id = $1 or (c.user_id is not null and c.user_id = $2)
      order by c.created_at desc limit 60`, [anon ?? "-", userId]);
  const seen = new Set<string>();
  return rows.filter((r) => { const k = `${r.nick.toLowerCase()}|${r.nakshatra}`; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, limit);
}

export type SkyView = { lat: number; lst: number; ayanamsa: number | null; bodies: Record<string, [number, number]>; planets: { planet: string; rashi: string; degree: number; nakshatra: string }[] };
export type KundliData = {
  timeKnown: boolean; lagnaSign: number | null; moonSign: number;
  planets: { planet: string; rashi: string; signIndex: number; degree: number; nakshatra: string; pada: number; house: number | null; dignity: string; retrograde: boolean; combust: boolean }[];
  yogas: { name: string; strength: string | null; rule: string; evidence: string[] }[];
  manglik: { flag: boolean; effective: boolean; cancellations: string[] } | null;
  mahadashas: { lord: string; start: string; end: string }[];
  current: { maha: string; antar: string; end: string } | null;
  /** D9: each graha's navamsa rashi (Vedic names), and the vargottama ones */
  navamsa: { lagna: string | null; planets: { planet: string; rashi: string }[]; vargottama: string[] } | null;
  /** birth time known only: the lord of each house and the house it sits in */
  houseLords: { house: number; rashi: string; lord: string; inHouse: number }[] | null;
  /** set when the detail is not bought: the blocks above are emptied server-side and only these counts are sent */
  teaser?: KundliTeaser;
};
/** Real computed hooks for the free kundli (no verdicts, no dates): spec v2.0 §2.3 tension markers. */
export type KundliTeaser = { yogas: number; manglikChecked: boolean; antarMonthsLeft: number | null; maha: string | null; antar: string | null; vargottama: number };
export type IdView = {
  id: string; nick: string; owner: boolean;
  title: string; nakshatra: string; nakDeva: string; pada: number; rashi: string; uncertain: boolean;
  /** precision tier (owner, 19 Dec): "full" = birth time known (lagna, houses, navamsa, exact dasha); "chandra" = time-free mode */
  precision: "full" | "chandra";
  /** One short paragraph about the person, written by the AI from the computed facts; null until it lands or if it can't. */
  reading: string | null;
  /** The computed chart as labelled facts: shown in place of the reading when the AI reading is unavailable. */
  facts: IdFact[];
  /** true while the AI may still write the reading (a provider is configured and no reading is cached yet) */
  readingComing: boolean;
  yoni: { en: string; hi: string } | null;
  gana: { name: string; gloss: string } | null;
  era: { lord: string; hi: string; name: string; endYear: number | null } | null;
  ai: boolean;
  rarity: string | null;
  sky: SkyView | null;
  /** owner only */
  birth?: { jd: number | null; label: string; lon: number | null };
  /** owner only: the real chart, for the kundli section (exact positions would reveal the birth moment publicly) */
  kundli?: KundliData;
  /** owner only: Kundli in detail bought */
  kundliPaid?: boolean;
  /** owner only: why the AI reading isn't there yet (diagnostics; never shown in the UI) */
  aiNote?: string;
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export async function idView(row: CosmicRow, viewerAnon: string | null): Promise<IdView> {
  const c = row.chart, m = c.moon as ChartV2["moon"] & { yoni?: string; gana?: string };
  const owner = !!viewerAnon && viewerAnon === row.anon_id;
  const cur = (c.dasha as { current?: { maha: string; maha_end: string } } | undefined)?.current;
  const total = await q<{ n: number; same: number }>(
    `select count(*)::int as n, count(*) filter (where chart->'moon'->>'nakshatra' = $1)::int as same from cosmic_ids`, [m.nakshatra]);
  const t = total[0];
  const rarity = t && t.n >= 500 ? `${((t.same / t.n) * 100).toFixed(1)}% of Rashi Patras are ${m.nakshatra}` : null;
  // Owner: the exact sky. Everyone else: Moon only, coarse (lib/sky-privacy.ts) so the birth moment can't be solved.
  const planets = c.planets.map((p) => ({ planet: p.planet, rashi: p.rashi ?? p.sign, degree: p.degree, nakshatra: p.nakshatra }));
  const sky = c.sky ? (owner
    ? { lat: c.sky.lat, lst: c.sky.lst, ayanamsa: (c as { ayanamsa?: number }).ayanamsa ?? null, bodies: c.sky.bodies, planets }
    : { ...publicSky(c.sky), ayanamsa: PUBLIC_AYANAMSA, planets: planets.filter((p) => p.planet === "Moon").map((p) => ({ ...p, degree: Math.floor(p.degree) })) }
  ) : null;
  const v: IdView = {
    id: row.id, nick: row.nick, owner,
    title: NAK_TITLE[m.nakshatra_index] ?? "", nakshatra: m.nakshatra, nakDeva: NAK_DEVA[m.nakshatra_index] ?? "", pada: m.pada, rashi: m.rashi,
    reading: cachedReading(row),
    // the Mangal Dosh verdict is part of the Kundli in detail (₹39, 22 Dec): not in the free facts
    facts: idFacts(c).filter((f) => row.paid || !/^Manglik/.test(f.k)),
    readingComing: !cachedReading(row) && aiAvailable(),
    uncertain: !!(m.uncertain?.nakshatra || m.uncertain?.rashi),
    precision: (c as { time_known?: boolean }).time_known ? "full" : "chandra",
    yoni: m.yoni ? { en: m.yoni, hi: YONI_HI[m.yoni] ?? m.yoni } : null,
    gana: m.gana ? GANA_HI[m.gana] ?? null : null,
    era: cur ? { lord: cur.maha, hi: GRAHA_HI[cur.maha] ?? cur.maha, name: ERA[cur.maha] ?? cur.maha, endYear: owner ? Number(cur.maha_end.slice(0, 4)) : null } : null, // end year + Moon degree narrows the birth date: owner only
    ai: !!row.copy?.ai,
    rarity, sky,
  };
  if (owner) { v.kundli = row.paid ? kundliOf(c) : sealKundli(kundliOf(c)); v.kundliPaid = !!row.paid; if (row.copy?.aiError) v.aiNote = row.copy.aiError; }
  if (owner && "birth_date" in row.input) {
    const [y, mo, d] = row.input.birth_date.split("-").map(Number);
    const time = row.input.birth_time ?? "time unknown";
    v.birth = {
      jd: c.sky?.jd ?? null,
      label: `${d} ${MONTHS[mo - 1]} ${y} · ${time}${row.input.place_name ? ` · ${row.input.place_name}` : ""}`,
      lon: null,
    };
  }
  return v;
}

/** The engine chart for the year page / pair, by ID (server only). */
export const chartOf = (row: CosmicRow) => row.chart;

const WEST = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
const VEDIC = ["Mesha", "Vrishabha", "Mithuna", "Karka", "Simha", "Kanya", "Tula", "Vrishchika", "Dhanu", "Makara", "Kumbha", "Meena"];
const vedic = (s: string) => VEDIC[WEST.indexOf(s)] ?? s;

/**
 * The free kundli (Kundli in detail not bought): the chart and graha table stay; yogas, Mangal Dosh, the dasha
 * timeline, navamsa and house lords are removed HERE, on the server, so none of it reaches the browser (rule 2's
 * spirit); only the counts in `teaser` go.
 */
export function sealKundli(k: KundliData, today = new Date()): KundliData {
  const end = k.current ? Date.parse(k.current.end + "T00:00:00Z") : NaN;
  const months = Number.isFinite(end) ? Math.max(0, Math.round((end - today.getTime()) / (30.44 * 864e5))) : null;
  return {
    ...k, yogas: [], manglik: null, mahadashas: [], current: null, navamsa: null, houseLords: null,
    teaser: { yogas: new Set(k.yogas.map((y) => y.name)).size, manglikChecked: !!k.manglik, antarMonthsLeft: months, maha: k.current?.maha ?? null, antar: k.current?.antar ?? null, vargottama: k.navamsa?.vargottama.length ?? 0 },
  };
}

export function kundliOf(c: ChartV2): KundliData {
  const x = c as ChartV2 & { yogas?: { name: string; present: boolean; strength?: string | null; rule: string; evidence?: string[] }[];
    manglik?: { flag: boolean; effective?: boolean; cancellations?: { evidence: string }[] };
    dasha?: { mahadashas?: { lord: string; start: string; end: string }[]; current?: { maha: string; antar: string; end: string } };
    navamsa?: { lagna?: string; planets?: Record<string, string>; vargottama?: string[] };
    house_lords?: { lord: string; sign: string; house: number; lord_in_house: number }[] };
  return {
    timeKnown: c.time_known, lagnaSign: c.lagna?.sign_index ?? null, moonSign: c.moon.sign_index,
    planets: c.planets.map((p) => ({ planet: p.planet, rashi: p.rashi ?? p.sign, signIndex: p.sign_index, degree: p.degree, nakshatra: p.nakshatra,
      pada: (p as { pada?: number }).pada ?? 0, house: p.house ?? null, dignity: (p as { dignity?: string }).dignity ?? "",
      retrograde: !!p.retrograde, combust: !!(p as { combust?: boolean }).combust })),
    yogas: (x.yogas ?? []).filter((y) => y.present).map((y) => ({ name: y.name, strength: y.strength ?? null, rule: indianText(jyotishWords(y.rule)), evidence: (y.evidence ?? []).map((e) => indianText(jyotishWords(e))) })),
    manglik: x.manglik ? { flag: x.manglik.flag, effective: x.manglik.effective ?? x.manglik.flag, cancellations: (x.manglik.cancellations ?? []).map((k) => indianText(String((k as { evidence: unknown }).evidence))) } : null,
    mahadashas: (x.dasha?.mahadashas ?? []).map((m) => ({ lord: m.lord, start: m.start, end: m.end })),
    current: x.dasha?.current ? { maha: x.dasha.current.maha, antar: x.dasha.current.antar, end: x.dasha.current.end } : null,
    navamsa: x.navamsa?.planets ? {
      lagna: c.time_known && x.navamsa.lagna ? vedic(x.navamsa.lagna) : null,
      planets: c.planets.map((p) => p.planet).filter((p) => x.navamsa!.planets![p]).map((p) => ({ planet: p, rashi: vedic(x.navamsa!.planets![p]) })),
      vargottama: x.navamsa.vargottama ?? [],
    } : null,
    houseLords: c.time_known && x.house_lords?.length ? x.house_lords.map((h) => ({ house: h.house, rashi: vedic(h.sign), lord: h.lord, inHouse: h.lord_in_house })) : null,
  };
}
