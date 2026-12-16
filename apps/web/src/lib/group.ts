import "server-only";
/**
 * Friend group chart (migration 0018, owner 16 Dec; the old Squad idea in the current design). Free. 2 to 8 people,
 * each phone adds one sky. The group page shows a web of who clicks with whom and a role for each person, all from
 * computed facts, and sends people to their individual matches (the sealed check, paid as usual).
 *
 * Privacy and the sealed score (CLAUDE.md 2): the web never shows a guna, a koota mark or any part of a score. Each
 * pair carries only what the free match receipt already shows: the pair type (from the two ganas) and up to one
 * sign-based contact between the charts (pairHooks). Members show as nickname + Chandra rashi + role; no birth date,
 * time, city, degrees or sky ids reach the page (members are addressed by position).
 */
import type { PersonInput } from "./astro";
import { astro } from "./astro";
import { pairHooks } from "./check-view";
import { createCosmicId, getCosmicId, type CosmicInput, type CosmicRow } from "./cosmic";
import { pairTypeName, pairTypeRule } from "./copy/pair-receipt";
import { q } from "./db";
import type { ChartV2 } from "./engine-types";
import { createPair, PairError } from "./pair";
import { shortId, track } from "./server";

export const GROUP_MIN = 2;
export const GROUP_MAX = 8;
export const GROUP_ID = /^[A-Za-z0-9]{8}$/;

export type Group = { id: string; name: string; anon_id: string; created_at: string };
type MemberRow = { cosmic_id: string; anon_id: string; nick: string; chart: ChartV2; input: Record<string, unknown> };
export type Tone = "spark" | "steady" | "friction" | "quiet";
export type Edge = { type: string; rule: string; tone: Tone; line: string | null };

export class GroupError extends Error { constructor(msg: string, public status = 400) { super(msg); } }

export async function getGroup(id: string): Promise<Group | null> {
  if (!GROUP_ID.test(id)) return null;
  return (await q<Group>(`select id, name, anon_id, created_at from friend_groups where id=$1`, [id]))[0] ?? null;
}

async function members(groupId: string): Promise<MemberRow[]> {
  return q<MemberRow>(
    `select m.cosmic_id, m.anon_id, c.nick, c.chart, c.input from friend_group_members m join cosmic_ids c on c.id = m.cosmic_id
      where m.group_id=$1 order by m.joined_at, m.cosmic_id`, [groupId]);
}

const inputOf = (i: Record<string, unknown>): PersonInput | null =>
  typeof i.birth_date === "string" ? { birth_date: i.birth_date, birth_time: (i.birth_time as string | null) ?? null, place_id: i.place_id as number } : null;

/** One pair's public-safe edge. The contact needs both birth inputs (purged after 30 days); the pair type never does. */
async function edgeOf(x: MemberRow, y: MemberRow): Promise<Edge> {
  const rf = { relationship: "bestie" as const, a: { gana: x.chart.moon.gana, rashi: x.chart.moon.rashi }, b: { gana: y.chart.moon.gana, rashi: y.chart.moon.rashi } };
  const base = { type: pairTypeName(rf), rule: pairTypeRule(rf) };
  const xi = inputOf(x.input), yi = inputOf(y.input);
  if (!xi || !yi) return { ...base, tone: "quiet", line: null };
  try {
    const m = await astro.matchV2(xi, yi, 6000);
    const h = pairHooks(m, { a: x.nick, b: y.nick })[0];
    if (!h) return { ...base, tone: "quiet", line: null };
    const tone: Tone = h.chapter === "Chemistry" ? "spark" : h.chapter === "Communication" ? "steady" : "friction";
    return { ...base, tone, line: h.text };
  } catch (e) {
    console.error("group edge", e);
    return { ...base, tone: "quiet", line: null };
  }
}

async function addMember(groupId: string, sky: CosmicRow, anon: string) {
  const ins = await q(`insert into friend_group_members(group_id, cosmic_id, anon_id) values ($1,$2,$3) on conflict do nothing returning cosmic_id`, [groupId, sky.id, anon]);
  if (!ins.length) throw new GroupError("You're already in this group. Each phone adds one sky.", 409);
  const all = await members(groupId);
  const me = all.find((m) => m.cosmic_id === sky.id)!;
  await Promise.all(all.filter((m) => m.cosmic_id !== sky.id).map(async (m) => {
    const [x, y] = m.cosmic_id < me.cosmic_id ? [m, me] : [me, m];
    await q(`insert into friend_group_edges(group_id, a, b, edge) values ($1,$2,$3,$4) on conflict (group_id, a, b) do update set edge = excluded.edge`,
      [groupId, x.cosmic_id, y.cosmic_id, await edgeOf(x, y)]);
  }));
}

export async function createGroup(name: string, sky: CosmicRow, anon: string, userId: string | null): Promise<string> {
  const [n] = await q<{ n: number }>(`select count(*)::int as n from friend_groups where anon_id=$1 and created_at > now() - interval '1 day'`, [anon]);
  if ((n?.n ?? 0) >= 5) throw new GroupError("That's five groups today. Try again tomorrow.", 429);
  const id = shortId(8);
  await q(`insert into friend_groups(id, name, anon_id, user_id) values ($1,$2,$3,$4)`, [id, name, anon, userId]);
  await addMember(id, sky, anon);
  await track("group_created", { anon, scanId: id });
  return id;
}

export async function joinGroup(g: Group, sky: CosmicRow, anon: string): Promise<void> {
  const all = await members(g.id);
  if (all.some((m) => m.anon_id === anon)) throw new GroupError("You're already in this group. Each phone adds one sky.", 409);
  if (all.length >= GROUP_MAX) throw new GroupError(`This group is full (${GROUP_MAX} people).`, 409);
  await addMember(g.id, sky, anon);
  await track("group_joined", { anon, scanId: g.id, props: { n: all.length + 1 } });
}

/** "Remove me": my sky leaves the group with every pair it was in. The last one out deletes the group. */
export async function leaveGroup(g: Group, anon: string): Promise<void> {
  const mine = (await q<{ cosmic_id: string }>(`delete from friend_group_members where group_id=$1 and anon_id=$2 returning cosmic_id`, [g.id, anon]))[0];
  if (!mine) return;
  await q(`delete from friend_group_edges where group_id=$1 and (a=$2 or b=$2)`, [g.id, mine.cosmic_id]);
  await q(`delete from friend_groups g where id=$1 and not exists (select 1 from friend_group_members where group_id=g.id)`, [g.id]);
}

// ---------------------------------------------------------------- roles (from each chart's graha dignities)
const DIGNITY: Record<string, number> = { exalted: 5, moolatrikona: 4, own: 4, "great friend": 3, friend: 2 };
const DIGNITY_WORD: Record<string, string> = { exalted: "exalted", moolatrikona: "in its moolatrikona", own: "in its own rashi", "great friend": "in a great friend's rashi", friend: "in a friend's rashi" };
const ROLES: { graha: string; hi: string; name: string; line: string }[] = [
  { graha: "Jupiter", hi: "Guru", name: "The Guru-strong one", line: "the one everyone asks before deciding anything" },
  { graha: "Mars", hi: "Mangal", name: "The Mangal-strong one", line: "first to say \"let's go\": turns plans into tickets" },
  { graha: "Venus", hi: "Shukra", name: "The Shukra-strong one", line: "picks the café, the playlist and the vibe" },
  { graha: "Mercury", hi: "Budh", name: "The Budh-strong one", line: "runs the group chat; quickest with words and plans" },
  { graha: "Saturn", hi: "Shani", name: "The Shani-strong one", line: "steady, on time, keeps everyone grounded" },
  { graha: "Sun", hi: "Surya", name: "The Surya-strong one", line: "the natural captain others look to" },
  { graha: "Moon", hi: "Chandra", name: "The Chandra-strong one", line: "the heart of the group; notices how everyone feels" },
];
const GANA_ROLE: Record<string, { name: string; line: string }> = {
  Deva: { name: "The peacemaker", line: "Deva gana: smooths things over when the chat heats up" },
  Manushya: { name: "The realist", line: "Manushya gana: the practical voice in every plan" },
  Rakshasa: { name: "The fearless one", line: "Rakshasa gana: says what everyone was thinking" },
};
export type Role = { name: string; line: string; why: string };

/** Each person gets one role: the strongest graha dignity across the group claims its role first. Kind words only. */
export function rolesOf(charts: ChartV2[]): Role[] {
  const cands: { i: number; r: number; s: number }[] = [];
  charts.forEach((c, i) => ROLES.forEach((role, r) => {
    const p = c.planets.find((x) => x.planet === role.graha);
    const s = p ? DIGNITY[p.dignity] ?? 0 : 0;
    if (s >= 3) cands.push({ i, r, s });
  }));
  cands.sort((x, y) => y.s - x.s || x.r - y.r || x.i - y.i);
  const out: (Role | null)[] = charts.map(() => null);
  const taken = new Set<number>();
  for (const c of cands) {
    if (out[c.i] || taken.has(c.r)) continue;
    const role = ROLES[c.r], p = charts[c.i].planets.find((x) => x.planet === role.graha)!;
    out[c.i] = { name: role.name, line: role.line, why: `${role.hi} sits ${DIGNITY_WORD[p.dignity]} in their birth chart` };
    taken.add(c.r);
  }
  return out.map((r, i) => r ?? (() => {
    const g = GANA_ROLE[charts[i].moon.gana ?? ""] ?? { name: "The wildcard", line: "keeps everyone guessing" };
    return { name: g.name, line: g.line, why: `${charts[i].moon.nakshatra} nakshatra, ${charts[i].moon.gana ?? "its"} gana` };
  })());
}

// ---------------------------------------------------------------- the public view
export type GroupView = {
  id: string; name: string; full: boolean; me: number | null;
  members: { i: number; nick: string; rashi: string; role: Role }[];
  edges: { a: number; b: number; edge: Edge }[];
};

export async function groupView(g: Group, viewerAnon: string | null): Promise<GroupView> {
  const all = await members(g.id);
  const idx = new Map(all.map((m, i) => [m.cosmic_id, i]));
  const roles = rolesOf(all.map((m) => m.chart));
  const edges = (await q<{ a: string; b: string; edge: Edge }>(`select a, b, edge from friend_group_edges where group_id=$1`, [g.id]))
    .filter((e) => idx.has(e.a) && idx.has(e.b)).map((e) => ({ a: idx.get(e.a)!, b: idx.get(e.b)!, edge: e.edge }));
  const me = viewerAnon ? all.findIndex((m) => m.anon_id === viewerAnon) : -1;
  return {
    id: g.id, name: g.name, full: all.length >= GROUP_MAX, me: me >= 0 ? me : null,
    members: all.map((m, i) => ({ i, nick: m.nick, rashi: m.chart.moon.rashi, role: roles[i] })), edges,
  };
}

/** A member opens their individual match with another member (by position): the usual sealed check. */
export async function matchInGroup(g: Group, anon: string, other: number): Promise<string> {
  const all = await members(g.id);
  const me = all.find((m) => m.anon_id === anon);
  if (!me) throw new GroupError("Add your sky to the group first.", 403);
  const them = all[other];
  if (!them || them.cosmic_id === me.cosmic_id) throw new GroupError("Pick someone else in the group.");
  const existing = (await q<{ id: string }>(
    `select id from scans where anon_id=$1 and ((a_cosmic_id=$2 and b_cosmic_id=$3) or (a_cosmic_id=$3 and b_cosmic_id=$2)) order by created_at desc limit 1`,
    [anon, me.cosmic_id, them.cosmic_id]))[0];
  if (existing) return existing.id;
  const a = await getCosmicId(me.cosmic_id), ti = inputOf(them.input);
  if (!a || !ti) throw new GroupError(`${them.nick}'s birth details were auto-deleted after 30 days, so a new match can't be made. Ask them to send you their invite link.`, 410);
  try {
    return await createPair({ a, b: { nick: them.nick, input: ti, cosmicId: them.cosmic_id }, relationship: "bestie", anon, via: "group" });
  } catch (e) {
    if (e instanceof PairError) throw new GroupError(e.message, 410);
    throw e;
  }
}

/** The sky to add: one of this phone's skies, or a new one from the details. */
export async function mySky(anon: string, skyId: string | undefined, me: (CosmicInput & { nick: string }) | undefined): Promise<CosmicRow> {
  if (skyId) {
    const s = await getCosmicId(skyId);
    if (!s || s.anon_id !== anon) throw new GroupError("That sky isn't on this phone. Add your details instead.", 404);
    return s;
  }
  const { nick, ...input } = me!;
  return createCosmicId(input, nick, anon, null);
}
