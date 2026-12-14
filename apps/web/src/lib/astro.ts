import "server-only";
import type { MatchV2 } from "./engine-types";

const BASE = (process.env.ASTRO_SERVICE_URL?.trim() || (process.env.VERCEL ? "https://kindly-kundli-production.up.railway.app" : "http://127.0.0.1:8000"));
const SECRET = process.env.ASTRO_SERVICE_SECRET ?? "dev-secret";

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(BASE + path, {
    ...init,
    headers: { "content-type": "application/json", "x-service-secret": SECRET, ...(init?.headers ?? {}) },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`astro ${path} ${res.status}: ${await res.text()}`);
  return res.json() as Promise<T>;
}

export type PersonInput = { birth_date: string; birth_time: string | null; place_id: number };

export type Koota = { name: string; score: number; max: number; detail: unknown };
export type Chart = {
  time_known: boolean;
  sun_sign_western: string;
  sun_sign_vedic: string;
  moon: { rashi: string; sign: string; sign_index: number; nakshatra: string; nakshatra_index: number; pada: number; uncertain: { nakshatra: boolean; rashi: boolean } };
  lagna: { sign: string; rashi: string; sign_index: number } | null;
  planets: { planet: string; sign: string; sign_index: number; house: number | null; retrograde: boolean }[];
  mangal_dosh: { flag: boolean };
};
export type MatchResult = {
  a: Chart;
  b: Chart;
  guna_milan: {
    total: number; max: 36; score_100: number; band: "low" | "average" | "good" | "excellent";
    kootas: Koota[]; doshas: { nadi: boolean; bhakoot: boolean };
    mangal: { a: boolean; b: boolean }; uncertain: boolean;
  };
};
export type Place = { id: number; name: string; country: string; cc: string; tz: string };

/** Engine error with the HTTP status and detail, so callers can map 400s (e.g. unknown place_id) to a field. */
export class AstroError extends Error {
  constructor(public status: number, public detail: string) { super(`astro ${status}: ${detail}`); }
}

export const astro = {
  places: (q: string) => call<Place[]>(`/places?q=${encodeURIComponent(q)}`),
  /** POST /v2/match: charts + guna milan + findings (docs/engine-v2.md). One call per check. */
  matchV2: async (a: PersonInput, b: PersonInput, timeoutMs = 4000): Promise<MatchV2> => {
    const res = await fetch(BASE + "/v2/match", {
      method: "POST", body: JSON.stringify({ a, b }), cache: "no-store", signal: AbortSignal.timeout(timeoutMs),
      headers: { "content-type": "application/json", "x-service-secret": SECRET },
    });
    if (!res.ok) {
      const text = await res.text();
      let detail = text;
      try { detail = String((JSON.parse(text) as { detail?: unknown }).detail ?? text); } catch { /* raw text */ }
      throw new AstroError(res.status, detail);
    }
    return res.json() as Promise<MatchV2>;
  },
  match: (a: PersonInput, b: PersonInput) => call<MatchResult>("/match", { method: "POST", body: JSON.stringify({ a, b }) }),
};

/** Current sidereal (Lahiri) positions for the home-page sky dial. */
export type SkyBody = { id: string; name: string; lon: number; speed: number; retrograde: boolean };
export async function sky(): Promise<SkyBody[]> {
  const t = await call<Record<string, { lon?: number; speed?: number; retrograde?: boolean }>>("/transits");
  const ids: Record<string, string> = { Sun: "SU", Moon: "MO", Mars: "MA", Mercury: "ME", Jupiter: "JU", Venus: "VE", Saturn: "SA", Rahu: "RA" };
  const out: SkyBody[] = [];
  for (const [name, id] of Object.entries(ids)) {
    const b = t[name];
    if (!b || typeof b.lon !== "number") continue;
    out.push({ id, name, lon: b.lon, speed: b.speed ?? 0, retrograde: !!b.retrograde || name === "Rahu" });
  }
  const ra = out.find((b) => b.id === "RA");
  if (ra) out.push({ id: "KE", name: "Ketu", lon: (ra.lon + 180) % 360, speed: ra.speed, retrograde: true });
  return out;
}
