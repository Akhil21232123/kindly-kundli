/** City search for the birth-city box: substring over names + aliases, big cities first, then a typo-tolerant pass. */
import type { City } from "./CityCombobox";
type Row = [number, string, string];

export const fold = (s: string) => s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();

/** Rank: big Indian cities (top 60 by population) first whenever they match at all — "banga" means Bengaluru —
 *  then exact name, name prefix, alternate/old name; ties keep the population order of cities.json. */
export function searchCities(rows: Row[], q: string, limit = 8): City[] {
  const query = fold(q);
  if (query.length < 2) return [];
  const hits: { c: City; k: number }[] = [];
  for (let i = 0; i < rows.length; i++) {
    const [id, label, key] = rows[i];
    if (!` ${key}`.includes(` ${query}`)) continue;
    const name = fold(label.split(",")[0]);
    const tier = name === query ? 0 : name.startsWith(query) ? 1 : 2;
    hits.push({ c: { id, label }, k: (i < 60 ? 0 : 10) + tier + i / 1e6 });
    if (hits.length > 400) break;
  }
  if (hits.length || query.length < 4) return hits.sort((a, b) => a.k - b.k).slice(0, limit).map((h) => h.c);
  // Nothing matched: allow a typo or two ("Hydrabaad", "Vishakapatnam") against each city's name and aliases.
  const max = query.length >= 8 ? 2 : 1;
  const near: { c: City; k: number }[] = [];
  for (let i = 0; i < rows.length; i++) {
    const [id, label, key] = rows[i];
    let best = 9;
    for (const w of key.split(" ")) {
      if (Math.abs(w.length - query.length) > max) continue;
      best = Math.min(best, editDistance(w, query, max));
      if (best === 0) break;
    }
    if (best <= max) near.push({ c: { id, label }, k: best * 10 + (i < 60 ? 0 : 5) + i / 1e6 });
  }
  return near.sort((a, b) => a.k - b.k).slice(0, limit).map((h) => h.c);
}

/** Damerau–Levenshtein (adjacent swaps count once), bailing out once past `max`. */
function editDistance(a: string, b: string, max: number): number {
  const m = a.length, n = b.length;
  let prev2: number[] = [], prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
      cur[j] = v; if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    prev2 = prev; prev = cur;
  }
  return prev[n];
}

