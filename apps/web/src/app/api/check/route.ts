import { warmUp } from "@/lib/warm";
import { z } from "zod";
import { astro, AstroError } from "@/lib/astro";
import { modeOf, RELATIONSHIPS } from "@/lib/checks";
import { astroX } from "@/lib/features/astro";
import { q } from "@/lib/db";
import { recordAction } from "@/lib/engagement/progress";
import { cleanNick } from "@/lib/features/safety";
import { anonId, background, rateLimit, shortId, track } from "@/lib/server";
import { getServerUser } from "@/lib/auth-server";

// PRD 01 §5.5 human copy, keyed by error code.
const COPY = {
  relationship: "Pick who we're checking.",
  nick: "Add a name or nickname (up to 24 characters).",
  nick_blocked: "Pick a different nickname.",
  dob: "That date doesn't exist — check the month.",
  dob_range: "Pick a year from 1940 onwards.",
  dob_future: "That date is in the future. Time travel is a premium feature.",
  under18: "Must be 18+ to use AstroApocalypse.",
  time: "Check the birth time, or leave it as Not sure.",
  place: "Pick a city from the list so we get the coordinates right.",
  consent: "Tick this to continue.",
} as const;
type Code = keyof typeof COPY;

class FieldError extends Error {
  constructor(public field: string, public code: Code) { super(COPY[code]); }
}

const Person = z.object({
  nick: z.string(),
  dob: z.string(),
  time: z.string().nullish(),
  place_id: z.union([z.number(), z.string()]),
});
const Body = z.object({
  relationship: z.string(),
  a: Person,
  b: Person,
  hide_names: z.boolean().optional().default(false),
  consent: z.unknown().optional(),
  ref: z.string().max(16).nullish(),
});

const today = () => new Date();
/** Real calendar date, year ≥ 1940, not in the future. */
function checkDob(s: string, field: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) throw new FieldError(field, "dob");
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) throw new FieldError(field, "dob");
  if (y < 1940) throw new FieldError(field, "dob_range");
  if (dt.getTime() > today().getTime()) throw new FieldError(field, "dob_future");
  return { y, mo, d };
}
function age({ y, mo, d }: { y: number; mo: number; d: number }) {
  const t = today();
  let a = t.getUTCFullYear() - y;
  if (t.getUTCMonth() + 1 < mo || (t.getUTCMonth() + 1 === mo && t.getUTCDate() < d)) a--;
  return a;
}

function parse(raw: unknown) {
  const p = Body.safeParse(raw);
  if (!p.success) {
    const path = p.error.issues[0]?.path ?? [];
    const k = path.join(".");
    const field = k.startsWith("a.") || k.startsWith("b.") ? k.replace(/\.(nick|dob|time|place_id)$/, ".$1") : (k || "body");
    const code: Code = k.endsWith("nick") ? "nick" : k.endsWith("dob") ? "dob" : k.endsWith("time") ? "time" : k.endsWith("place_id") ? "place" : k === "relationship" ? "relationship" : "consent";
    throw new FieldError(field, code);
  }
  const b = p.data;
  if (!(RELATIONSHIPS as readonly string[]).includes(b.relationship)) throw new FieldError("relationship", "relationship");
  const person = (key: "a" | "b") => {
    const x = b[key];
    const nick = x.nick.trim().replace(/\s+/g, " ");
    if (nick.length < 1 || nick.length > 24) throw new FieldError(`${key}.nick`, "nick");
    if (!cleanNick(nick)) throw new FieldError(`${key}.nick`, "nick_blocked");
    const dob = checkDob(x.dob, `${key}.dob`);
    const time = x.time ?? null;
    if (time !== null) {
      const t = /^(\d{2}):(\d{2})$/.exec(time);
      if (!t || Number(t[1]) > 23 || Number(t[2]) > 59) throw new FieldError(`${key}.time`, "time");
    }
    const pid = typeof x.place_id === "string" ? Number(x.place_id) : x.place_id;
    if (!Number.isInteger(pid) || pid <= 0) throw new FieldError(`${key}.place_id`, "place");
    return { nick, input: { birth_date: x.dob, birth_time: time, place_id: pid } };
  };
  const a = person("a");
  const bb = person("b");
  // v4: no 18+ checkbox; the form shows a notice line instead. `consent` is accepted and ignored.
  return { relationship: b.relationship as (typeof RELATIONSHIPS)[number], a, b: bb, hide_names: b.hide_names, ref: b.ref ?? null };
}

// POST /api/check → 200 {id} | 400 {error, field} | 429 | 502. Calls the engine ONCE; stores the full result server-side.
export async function POST(req: Request) {
  const t0 = Date.now();
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!rateLimit("check:" + ip, 20, 60_000)) return Response.json({ error: "Too many checks. Breathe. Try in a minute." }, { status: 429 });

  let v: ReturnType<typeof parse>;
  try {
    v = parse(await req.json().catch(() => null));
  } catch (e) {
    if (e instanceof FieldError) return Response.json({ error: e.message, field: e.field, code: e.code }, { status: 400 });
    throw e;
  }

  // Intentional caching (owner, 19 Dec): the same two people entered again on this phone or account open the match
  // already made (paid one first), so nothing is recomputed, no AI is spent and "My profile" doesn't fill with copies.
  const [anon, user] = await Promise.all([anonId(true), getServerUser()]);
  const same = (await q<{ id: string }>(
    `select id from scans where (anon_id = $1 or (user_id is not null and user_id = $2)) and a_input <> '{}'::jsonb
        and lower(a_nick) = lower($3) and lower(b_nick) = lower($4) and a_input = $5::jsonb and b_input = $6::jsonb and mode = $7
      order by (paid or unlocked_tier is not null) desc, created_at desc limit 1`,
    [anon, user?.id ?? null, v.a.nick, v.b.nick, JSON.stringify(v.a.input), JSON.stringify(v.b.input), modeOf(v.relationship)]).catch(() => []))[0];
  if (same) return Response.json({ id: same.id, reused: true });

  let result;
  try {
    result = await astro.matchV2(v.a.input, v.b.input);
  } catch (e) {
    if (e instanceof AstroError && (e.status === 400 || e.status === 422) && /place/i.test(e.detail)) {
      // Which side? Cast A alone: if that works, B's city is the unknown one. (Rare path.)
      const aOk = await astroX.chart(v.a.input).then(() => true, () => false);
      return Response.json({ error: COPY.place, field: aOk ? "b.place_id" : "a.place_id", code: "place" }, { status: 400 });
    }
    console.error("check engine", e);
    return Response.json({ error: "The stars timed out. Your details are still here.", retry: true }, { status: 502 });
  }

  const id = shortId(8);
  const ref = v.ref && /^[A-Za-z0-9]{6,16}$/.test(v.ref) ? v.ref : null;
  await q(
    `insert into scans(id, anon_id, user_id, mode, a_nick, b_nick, hide_names, a_input, b_input, result, ref_scan_id, engine_version)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,2)`,
    [id, anon, user?.id ?? null, modeOf(v.relationship), v.a.nick, v.b.nick, v.hide_names, v.a.input, v.b.input, result, ref],
  );
  // Free AI roasts are started by the first GET /api/check/[id] (which the client calls right away), not here:
  // work scheduled with after() keeps this response open on Vercel until it finishes.
  background(async () => {
    await track("check_created", { anon, scanId: id, props: { relationship: v.relationship, time_known_a: !!v.a.input.birth_time, time_known_b: !!v.b.input.birth_time, ref: !!ref, ms: Date.now() - t0 } });
    if (anon) await recordAction(anon, "scan_created", { scanId: id, mode: modeOf(v.relationship) }).catch((e) => console.error("xp", e));
  });
  return Response.json({ id });
}

/** Warm-up ping from the form (see lib/warm.ts). */
export const GET = warmUp;
