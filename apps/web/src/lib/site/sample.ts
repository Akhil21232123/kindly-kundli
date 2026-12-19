import "server-only";
/**
 * The landing page's real preview: what the engine computes for two MADE-UP births (not real people), so a first-time
 * visitor sees the actual output before typing anything. Computed by the engine (/v2/chart, /v2/year, /v2/match) and
 * worded by the same pure code the real pages use (no AI, no banks). Cached for a day; if the engine is unreachable the
 * entry is short-lived and the section is simply left out.
 */
import { cacheLife } from "next/cache";
import { engine, kundliOf, type KundliData } from "@/lib/cosmic";
import type { ChartV2, MatchV2 } from "@/lib/engine-types";
import { ERA, GANA_HI, GRAHA_HI, NAK_DEVA, NAK_TITLE, RASHI_DEVA, YONI_HI } from "@/lib/copy/id-lines";
import { composeAreas, type AreaCard, type EngineYear } from "@/lib/year/compose";
import { buildMarksheet, type Marksheet } from "@/lib/check-view";
import { FORECAST_YEAR } from "@/lib/year/when";

/** Made-up births. Shown on the page with their details so people see input → output. */
export const SAMPLE_A = { birth_date: "2001-03-12", birth_time: "07:40", place_id: 1269515, label: "12 Mar 2001, 7:40 am, Jaipur" };
export const SAMPLE_B = { birth_date: "1999-12-02", birth_time: "19:10", place_id: 1259229, label: "2 Dec 1999, 7:10 pm, Pune" };

export type Sample = {
  id: {
    nakshatra: string; nakDeva: string; pada: number; rashi: string; rashiDeva: string; title: string;
    yoni: { en: string; hi: string } | null; gana: { name: string; gloss: string } | null;
    era: { name: string; hi: string; end: string } | null; lagna: string | null; kundli: KundliData;
  };
  year: { grid: { key: string; title: string; word: string; strength: string }[]; card: AreaCard | null };
  match: Pick<Marksheet, "total" | "band" | "result" | "subjects" | "mangal" | "doshas">;
};

const person = ({ birth_date, birth_time, place_id }: typeof SAMPLE_A) => ({ birth_date, birth_time, place_id });

export async function getSample(): Promise<Sample | null> {
  "use cache";
  try {
    const [chart, { year }, match] = await Promise.all([
      engine<ChartV2>("/v2/chart", person(SAMPLE_A)),
      engine<{ year: EngineYear }>("/v2/year", { person: person(SAMPLE_A), year: FORECAST_YEAR }, 8000),
      engine<MatchV2>("/v2/match", { a: person(SAMPLE_A), b: person(SAMPLE_B) }),
    ]);
    cacheLife("days");
    const m = chart.moon as ChartV2["moon"] & { yoni?: string; gana?: string };
    const cur = (chart.dasha as { current?: { maha: string; maha_end: string } } | undefined)?.current;
    const areas = composeAreas(year, { focus: "career" }, true) ?? [];
    const ms = buildMarksheet({ id: "sample", result: match, labels: { a: "Sample A", b: "Sample B" } });
    return {
      id: {
        nakshatra: m.nakshatra, nakDeva: NAK_DEVA[m.nakshatra_index] ?? "", pada: m.pada, rashi: m.rashi, rashiDeva: RASHI_DEVA[m.sign_index] ?? "",
        title: NAK_TITLE[m.nakshatra_index] ?? "",
        yoni: m.yoni ? { en: m.yoni, hi: YONI_HI[m.yoni] ?? m.yoni } : null,
        gana: m.gana ? GANA_HI[m.gana] ?? null : null,
        era: cur ? { name: ERA[cur.maha] ?? cur.maha, hi: GRAHA_HI[cur.maha] ?? cur.maha, end: cur.maha_end.slice(0, 4) } : null,
        lagna: (chart.lagna as { rashi?: string } | null)?.rashi ?? null,
        kundli: kundliOf(chart),
      },
      year: {
        grid: areas.map((a) => ({ key: a.key, title: a.title, word: a.word, strength: a.strength })),
        card: areas.find((a) => a.key === "career") ?? areas[0] ?? null,
      },
      match: { total: ms.total, band: ms.band, result: ms.result, subjects: ms.subjects, mangal: ms.mangal, doshas: ms.doshas },
    };
  } catch (e) {
    cacheLife("seconds"); // engine down: don't keep the miss; the page leaves the section out
    console.error("landing sample", e);
    return null;
  }
}
