import "server-only";
import type { Chart, PersonInput } from "@/lib/astro";

// Same contract as lib/astro.ts, for the feature endpoints in services/astro/app/extra.py.
const BASE = (process.env.ASTRO_SERVICE_URL?.trim() || (process.env.VERCEL ? "https://kindly-kundli-production.up.railway.app" : "http://127.0.0.1:8000"));
const SECRET = process.env.ASTRO_SERVICE_SECRET ?? "dev-secret";

async function call<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(BASE + path, {
    method: "POST",
    body: JSON.stringify(body),
    headers: { "content-type": "application/json", "x-service-secret": SECRET },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`astro ${path} ${res.status}: ${await res.text()}`);
  return res.json() as Promise<T>;
}

export type PlanetRef = { who: "a" | "b" | "t"; planet: string; sign_index: number };
export type Clash = { kind: "natal" | "transit"; relation: string; tension: number; p1: PlanetRef; p2: PlanetRef };
export type Transits = Record<string, { sign: string; sign_index: number; retrograde: boolean }>;
export type KaleshResult = {
  a: Chart; b: Chart; transits: Transits;
  cause: Clash | null; top: Clash[]; level: number;
  flags: { mercury_rx: boolean; venus_rx: boolean; mars_rx: boolean };
};
export type SquadRole = "glue" | "drama_starter" | "peacemaker" | "planner" | "chaos_agent";
export type SquadResult = {
  n: number;
  pairs: { i: number; j: number; total: number; score_100: number; nadi: boolean; bhakoot: boolean }[];
  matrix: (number | null)[][];
  group_score_100: number; group_total_36: number; band: string;
  roles: SquadRole[]; means: number[];
  elements: Record<string, number>; dominant_element: "fire" | "earth" | "air" | "water" | "mixed";
};

export const astroX = {
  chart: (p: PersonInput) => call<Chart>("/chart", p),
  kalesh: (a: PersonInput, b: PersonInput) => call<KaleshResult>("/kalesh", { a, b }),
  squad: (members: PersonInput[]) => call<SquadResult & { charts: Chart[] }>("/squad", { members }),
};
