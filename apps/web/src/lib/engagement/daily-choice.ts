import "server-only";
import { cookies } from "next/headers";
import { getCosmicId, listMySkies } from "../cosmic";
import { getProfile } from "./server";

/** Daily Kalesh "whose day" cookie: `c:<skyId>` (one of my skies) or `r:<moon>[:<nakshatra>]` (picked / worked out). */
export const DAILY_COOKIE = "aa_daily";
/** Daily "which city" cookie: a GeoNames place id the person picked (sunrise, Rahu Kaal and choghadiya are local). */
export const DAILY_CITY_COOKIE = "aa_daily_city";
/** bav: the sky's natal Ashtakavarga row for Chandra (engine v5 charts only), for the Daily's Moon-transit weighting.
 *  birthPlace: the sky's birth city while its birth inputs still exist (they auto-purge after 30 days). */
export type DailyChoice = { moon: number; nak: number | null; who: string | null; skyId: string | null; bav?: number[] | null; birthPlace?: number | null; fromProfile?: true };

/** The person's own explicit choice, or null (then /daily asks first: never a forecast for a rashi nobody chose). */
export async function dailyChoice(anon: string | null): Promise<DailyChoice | null> {
  const raw = (await cookies()).get(DAILY_COOKIE)?.value ?? "";
  let m = /^c:([A-Za-z0-9_-]{4,32})$/.exec(raw);
  if (m) {
    const c = await skyChoice(m[1]);
    if (c) return c;
  }
  m = /^r:(\d{1,2})(?::(\d{1,2}))?$/.exec(raw);
  if (m && +m[1] < 12) return { moon: +m[1], nak: m[2] != null && +m[2] < 27 ? +m[2] : null, who: null, skyId: null };
  // Before the cookie existed: honour a rashi the person explicitly set (picked or worked out), never a derived one.
  const p = anon ? await getProfile(anon, false) : null;
  if (p && p.moon_sign_index !== null && (p.source === "pick" || p.source === "birth")) return { moon: p.moon_sign_index, nak: p.nakshatra_index, who: null, skyId: null, fromProfile: true };
  return null;
}

/** Whose day /daily shows, and so whose day the ₹10 report or 30-day pass pays for: the explicit choice, else (a
 *  returning visitor who never picked) their first saved sky. A saved sky beats the old cookie-less profile fallback.
 *  The page and /api/daily/pass must agree, or the paywall shows a day the pay route refuses. */
export async function shownDailyChoice(anon: string | null, userId: string | null, skies?: { id: string }[]): Promise<DailyChoice | null> {
  const picked = await dailyChoice(anon);
  const list = skies ?? await listMySkies(anon, userId);
  const first = list[list.length - 1];
  if (picked && !(picked.fromProfile && first)) return picked;
  return first ? (await skyChoice(first.id)) ?? picked : picked;
}

/** The Daily for one of this person's skies (the caller checks it is theirs). Returning visitors with skies but no
 *  explicit choice land on their first sky's day (owner spec, 17 Dec: skip the picker for returning users). */
export async function skyChoice(id: string): Promise<DailyChoice | null> {
  const c = await getCosmicId(id);
  if (!c?.chart?.moon) return null;
  const place = "place_id" in c.input && typeof c.input.place_id === "number" ? c.input.place_id : null;
  return { moon: c.chart.moon.sign_index, nak: c.chart.moon.nakshatra_index ?? null, who: c.nick, skyId: c.id, bav: c.chart.ashtakavarga?.bav?.Moon ?? null, birthPlace: place };
}

/** Where the day is computed: the city the person picked, else the sky's birth city, else New Delhi (null). */
export async function dailyPlace(choice: DailyChoice | null): Promise<{ placeId: number | null; source: "picked" | "birth" | "default" }> {
  const raw = (await cookies()).get(DAILY_CITY_COOKIE)?.value ?? "";
  if (/^\d{1,9}$/.test(raw)) return { placeId: +raw, source: "picked" };
  if (choice?.birthPlace) return { placeId: choice.birthPlace, source: "birth" };
  return { placeId: null, source: "default" };
}
