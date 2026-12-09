import "server-only";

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

export const astro = {
  places: (q: string) => call<Place[]>(`/places?q=${encodeURIComponent(q)}`),
  match: (a: PersonInput, b: PersonInput) => call<MatchResult>("/match", { method: "POST", body: JSON.stringify({ a, b }) }),
};
