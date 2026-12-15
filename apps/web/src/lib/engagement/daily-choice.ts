import "server-only";
import { cookies } from "next/headers";
import { getCosmicId } from "../cosmic";
import { getProfile } from "./server";

/** Daily Kalesh "whose day" cookie: `c:<skyId>` (one of my skies) or `r:<moon>[:<nakshatra>]` (picked / worked out). */
export const DAILY_COOKIE = "aa_daily";
/** bav: the sky's natal Ashtakavarga row for Chandra (engine v5 charts only), for the Daily's Moon-transit weighting. */
export type DailyChoice = { moon: number; nak: number | null; who: string | null; skyId: string | null; bav?: number[] | null };

/** The person's own explicit choice, or null (then /daily asks first: never a forecast for a rashi nobody chose). */
export async function dailyChoice(anon: string | null): Promise<DailyChoice | null> {
  const raw = (await cookies()).get(DAILY_COOKIE)?.value ?? "";
  let m = /^c:([A-Za-z0-9_-]{4,32})$/.exec(raw);
  if (m) {
    const c = await getCosmicId(m[1]);
    if (c?.chart?.moon) return { moon: c.chart.moon.sign_index, nak: c.chart.moon.nakshatra_index ?? null, who: c.nick, skyId: c.id, bav: c.chart.ashtakavarga?.bav?.Moon ?? null };
  }
  m = /^r:(\d{1,2})(?::(\d{1,2}))?$/.exec(raw);
  if (m && +m[1] < 12) return { moon: +m[1], nak: m[2] != null && +m[2] < 27 ? +m[2] : null, who: null, skyId: null };
  // Before the cookie existed: honour a rashi the person explicitly set (picked or worked out), never a derived one.
  const p = anon ? await getProfile(anon, false) : null;
  if (p && p.moon_sign_index !== null && (p.source === "pick" || p.source === "birth")) return { moon: p.moon_sign_index, nak: p.nakshatra_index, who: null, skyId: null };
  return null;
}
