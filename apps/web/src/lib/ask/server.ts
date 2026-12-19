import "server-only";
/**
 * Ask one question / Big Decisions: rows, ownership and the free views. Private to the owner (this phone's anon
 * cookie or the signed-in account). Before payment the browser gets ONLY the free teaser (topic, the person's own
 * question, the strength label, one hook line; for the report the section list and two hooks): never the answer,
 * the months, the evidence or the report text.
 */
import type { PersonItem } from "@/components/cosmic/PersonSwitch";
import { getServerUser } from "../auth-server";
import { engine, listMySkies, type CosmicRow } from "../cosmic";
import { q } from "../db";
import { anonId, shortId } from "../server";
import { decideHooks, hookLine, STRENGTH_MEANS, STRENGTH_WORD } from "./lines";
import type { EngineAsk, EngineDecide, Strength, TopicKey } from "./types";
import type { AnswerText, SectionText } from "./lines";

export type QuestionRow = { id: string; cosmic_id: string; anon_id: string; user_id: string | null; topic: TopicKey; question: string; data: EngineAsk; copy: { answer?: AnswerText } | null; paid: boolean; created_at: string };
export type DecisionRow = { id: string; cosmic_id: string; anon_id: string; user_id: string | null; start_ym: string; data: EngineDecide; copy: { overview: string; sections: Record<string, SectionText> } | null; paid: boolean; created_at: string };

const person = (c: CosmicRow) => {
  if (!("birth_date" in c.input)) throw new Error("inputs purged");
  return { birth_date: c.input.birth_date, birth_time: c.input.birth_time, place_id: c.input.place_id };
};

export async function createQuestion(c: CosmicRow, topic: TopicKey, question: string, anon: string, userId: string | null): Promise<QuestionRow> {
  // the same question about the same sky, asked again this month: open it (answer and payment included), don't redo it
  const same = (await q<QuestionRow>(
    `select * from questions where cosmic_id=$1 and topic=$2 and lower(trim(question))=lower(trim($3))
        and (anon_id=$4 or (user_id is not null and user_id=$5)) and created_at > now() - interval '30 days'
      order by paid desc, created_at desc limit 1`, [c.id, topic, question, anon, userId]))[0];
  if (same) return same;
  const data = await engine<EngineAsk>("/v2/ask", { person: person(c), topic, months: 12 }, 8000);
  return (await q<QuestionRow>(
    `insert into questions(id, cosmic_id, anon_id, user_id, topic, question, data) values ($1,$2,$3,$4,$5,$6,$7) returning *`,
    [shortId(10), c.id, anon, userId, topic, question, data]))[0];
}

/** One report per person per start month: asking again opens the same one (paid stays paid). */
export async function upsertDecision(c: CosmicRow, anon: string, userId: string | null): Promise<DecisionRow> {
  const data = await engine<EngineDecide>("/v2/decide", { person: person(c), months: 24 }, 10000);
  const existing = (await q<DecisionRow>(`select * from decisions where cosmic_id=$1 and start_ym=$2`, [c.id, data.start]))[0];
  if (existing) return existing;
  return (await q<DecisionRow>(
    `insert into decisions(id, cosmic_id, anon_id, user_id, start_ym, data) values ($1,$2,$3,$4,$5,$6)
     on conflict (cosmic_id, start_ym) do update set start_ym = excluded.start_ym returning *`,
    [shortId(10), c.id, anon, userId, data.start, data]))[0];
}

export const getQuestion = async (id: string) => (await q<QuestionRow>(`select * from questions where id=$1`, [id]))[0] ?? null;
export const getDecision = async (id: string) => (await q<DecisionRow>(`select * from decisions where id=$1`, [id]))[0] ?? null;

/** Owner = the phone that made it, or the signed-in account it belongs to. */
export async function isOwner(row: { anon_id: string; user_id: string | null }): Promise<boolean> {
  const [anon, user] = await Promise.all([anonId(false), getServerUser().catch(() => null)]);
  return (!!anon && anon === row.anon_id) || (!!user && !!row.user_id && user.id === row.user_id);
}

export type AskTeaser = { strength: Strength; label: string; means: string; hook: string; time_known: boolean; window: string };
/** The free part of a question: strength label + one hook line. Nothing else from the reading. */
export function askTeaser(d: EngineAsk): AskTeaser {
  const r = d.reading;
  return { strength: r.strength, label: STRENGTH_WORD[r.strength], means: STRENGTH_MEANS[r.strength], hook: hookLine(r.hook, r), time_known: d.time_known, window: `${d.months}` };
}
export const decideTeaser = (d: EngineDecide) => ({ hooks: decideHooks(d), months: d.months, time_known: d.time_known });

/** Pickers: every sky this person made. */
export async function myPeople(base: "/ask" | "/decide", extra = ""): Promise<PersonItem[]> {
  const [anon, user] = await Promise.all([anonId(false), getServerUser()]);
  const skies = await listMySkies(anon, user?.id ?? null);
  return skies.map((s) => ({ id: s.id, nick: s.nick, sub: `${s.rashi} · ${s.nakshatra}`, href: `${base}?c=${s.id}${extra}` }));
}

/** This person's questions and reports (for "My profile", /me). */
export async function myQuestions(limit = 20) {
  const [anon, user] = await Promise.all([anonId(false), getServerUser().catch(() => null)]);
  if (!user) return []; // saved readings are listed for a signed-in person only (owner, 19 Dec)
  return q<{ id: string; nick: string; topic: TopicKey; question: string; paid: boolean }>(
    `select x.id, c.nick, x.topic, x.question, x.paid from questions x join cosmic_ids c on c.id = x.cosmic_id
      where x.anon_id = $1 or (x.user_id is not null and x.user_id = $2) order by x.created_at desc limit ${limit}`, [anon ?? "-", user?.id ?? null]);
}
export async function myDecisions(limit = 20) {
  const [anon, user] = await Promise.all([anonId(false), getServerUser().catch(() => null)]);
  if (!user) return [];
  return q<{ id: string; nick: string; start_ym: string; paid: boolean }>(
    `select x.id, c.nick, x.start_ym, x.paid from decisions x join cosmic_ids c on c.id = x.cosmic_id
      where x.anon_id = $1 or (x.user_id is not null and x.user_id = $2) order by x.created_at desc limit ${limit}`, [anon ?? "-", user?.id ?? null]);
}
