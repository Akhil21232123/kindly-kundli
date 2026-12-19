import { cookies } from "next/headers";
import { z } from "zod";
import { getServerUser } from "@/lib/auth-server";
import { getCosmicId } from "@/lib/cosmic";
import { q } from "@/lib/db";
import { DAILY_CITY_COOKIE, DAILY_COOKIE } from "@/lib/engagement/daily-choice";
import { chartFromBirth, saveChartProfile, savePickedRashi } from "@/lib/engagement/server";
import { ID_RE } from "@/lib/features/input";
import { anonId, rateLimit } from "@/lib/server";

const Body = z.union([
  z.object({ pick: z.number().int().min(0).max(11) }),
  z.object({ city: z.number().int().positive().max(999_999_999).nullable() }),
  z.object({ sky: z.string().regex(ID_RE) }),
  z.object({ birth: z.object({
    birth_date: z.iso.date(),
    birth_time: z.string().regex(/^\d{2}:\d{2}$/).nullable(),
    place_id: z.number().int().positive(),
  }) }),
]);

// "Whose day?" for Daily Kalesh: one of my skies, a picked rashi, or birth details worked out once (NOT stored:
// only sign / nakshatra indexes are kept). The choice is remembered in a cookie so /daily renders it on the server.
export async function POST(req: Request) {
  const anon = (await anonId(true))!;
  if (!rateLimit("eprof:" + anon, 10, 60_000)) return Response.json({ error: "Slow down." }, { status: 429 });
  const b = Body.safeParse(await req.json().catch(() => null));
  if (!b.success) return Response.json({ error: "Check the details." }, { status: 400 });
  // a guest's choice lasts until the browser closes (owner, 19 Dec: details first every visit); signed in, a year
  const signedIn = !!(await getServerUser().catch(() => null));
  const remember = async (v: string) => (await cookies()).set(DAILY_COOKIE, v, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", ...(signedIn ? { maxAge: 60 * 60 * 24 * 365 } : {}), path: "/" });
  if ("city" in b.data) {
    // which city the day is computed for (sunrise, Rahu Kaal, choghadiya); null = back to the default
    const jar = await cookies();
    if (b.data.city === null) jar.delete(DAILY_CITY_COOKIE);
    else jar.set(DAILY_CITY_COOKIE, String(b.data.city), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 60 * 60 * 24 * 365, path: "/" });
    return Response.json({ ok: true });
  }
  if ("pick" in b.data) {
    await remember(`r:${b.data.pick}`);
    return Response.json({ profile: await savePickedRashi(anon, b.data.pick) });
  }
  if ("sky" in b.data) {
    const c = await getCosmicId(b.data.sky);
    const user = c && c.anon_id !== anon ? await getServerUser() : null;
    const mine = c && (c.anon_id === anon || (user && (await q<{ ok: boolean }>(`select user_id = $2 as ok from cosmic_ids where id = $1`, [c.id, user.id]))[0]?.ok));
    if (!c || !mine) return Response.json({ error: "That sky isn't in your skies." }, { status: 404 });
    await remember(`c:${c.id}`);
    return Response.json({ profile: await savePickedRashi(anon, c.chart.moon.sign_index) });
  }
  try {
    const chart = await chartFromBirth(b.data.birth);
    await remember(`r:${chart.moon.sign_index}:${chart.moon.nakshatra_index}`);
    return Response.json({ profile: await saveChartProfile(anon, chart, "birth") });
  } catch {
    return Response.json({ error: "The stars are buffering. Try again." }, { status: 502 });
  }
}
