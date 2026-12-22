/**
 * "My profile" (signed in only): everything this person made, from the database: their Rashi Patras, Year-ahead readings and matches.
 * Found by this device's anon cookie, plus the signed-in account (Google) so it follows them across phones.
 */
import { CosmicLoader } from "@/components/loader/CosmicLoader";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { BtnLink, Caption, EntertainmentNote, Title } from "@/components/film";
import { AccountPanel } from "@/components/cosmic/AccountPanel";
import { ReferPanel } from "@/components/share/ReferPanel";
import { creditsLeft } from "@/lib/checks";
import { getOrCreateCode, recordDevice, referralStats } from "@/lib/referral";
import { SITE_URL } from "@/lib/site/url";
import { getServerUser } from "@/lib/auth-server";
import { q } from "@/lib/db";
import { anonId } from "@/lib/server";
import { myCrushes } from "@/lib/crush";
import { ambassadorPanel } from "@/lib/ambassador";
import { myDecisions, myQuestions } from "@/lib/ask/server";
import { TOPIC_TITLE } from "@/lib/ask/topics";

export const metadata: Metadata = { title: "My profile", robots: { index: false } };

type Props = { searchParams: Promise<{ auth?: string }> };

export default function Page({ searchParams }: Props) {
  return <Suspense fallback={<CosmicLoader kind="page" overlay={false} label="Opening your profile" />}><Me searchParams={searchParams} /></Suspense>;
}

type Sky = { id: string; nick: string; nak: string; rashi: string; created_at: string };
type Yr = { id: string; nick: string; paid: boolean; nak: string | null; rashi: string | null };
type Gift = { id: string; paid: boolean; redeemed_at: string | null };
type Match = { id: string; a_nick: string; b_nick: string; mode: string; unlocked_tier: string | null; paid: boolean; created_at: string };

function uniq<T>(xs: T[], key: (x: T) => string): T[] {
  const seen = new Set<string>();
  return xs.filter((x) => { const k = key(x); if (seen.has(k)) return false; seen.add(k); return true; });
}

async function Me({ searchParams }: Props) {
  await connection();
  const sp = await searchParams;
  const status = sp.auth === "ok" ? "ok" : sp.auth === "failed" ? "failed" : null;
  const [anon, user] = await Promise.all([anonId(false), getServerUser().catch(() => null)]);
  // "My profile" is behind sign-in (owner, 19 Dec): a guest sees nothing saved, only the way in
  if (!user) {
    return (
      <main className="me me--guest">
        <div>
          <Caption>My profile</Caption>
          <Title size="l">Sign in to see your readings</Title>
        </div>
        <p className="me-lede">Your kundlis, year ahead, matches, questions and reports are kept in your account, so they open on any phone. Sign in with Google to see them.</p>
        <AccountPanel email={null} signedIn={false} status={status} />
      </main>
    );
  }
  const who = `(anon_id = $1 or (user_id is not null and user_id = $2))`;
  const args = [anon ?? "-", user?.id ?? null];
  const [skies, years, matches] = anon || user ? await Promise.all([
    q<Sky>(`select id, nick, chart->'moon'->>'nakshatra' as nak, chart->'moon'->>'rashi' as rashi, created_at from cosmic_ids where ${who} order by created_at desc limit 50`, args),
    q<Yr>(`select y.id, c.nick, y.paid, c.chart->'moon'->>'nakshatra' as nak, c.chart->'moon'->>'rashi' as rashi from years y join cosmic_ids c on c.id = y.cosmic_id where (y.anon_id = $1 or (y.user_id is not null and y.user_id = $2)) order by y.created_at desc limit 50`, args),
    // Also matches someone else made with one of my skies (through my invite link): they open for both people.
    q<Match>(`select id, a_nick, b_nick, mode, unlocked_tier, paid, created_at from scans where ${who}
      or a_cosmic_id in (select id from cosmic_ids where ${who}) or b_cosmic_id in (select id from cosmic_ids where ${who})
      order by created_at desc limit 50`, args),
  ]) : [[], [], []];
  // the same person entered again makes a new sky each time (owner, 19 Dec: the same name five times): list each person
  // once (newest sky; a paid year ahead before a preview; an opened match before a sealed one)
  const skiesU = uniq(skies, (s) => `${s.nick.trim().toLowerCase()}|${s.rashi}|${s.nak}`);
  const yearsU = uniq([...years].sort((a, b) => Number(b.paid) - Number(a.paid)), (y) => `${y.nick.trim().toLowerCase()}|${y.rashi}|${y.nak}`);
  const matchesU = uniq([...matches].sort((a, b) => Number(!!(b.unlocked_tier || b.paid)) - Number(!!(a.unlocked_tier || a.paid))), (m) => [m.a_nick, m.b_nick].map((x) => x.trim().toLowerCase()).sort().join("|"));
  const [code, stats, credits, gifts, crushes, groups, campus] = await Promise.all([
    user ? getOrCreateCode(user.id).catch(() => null) : null,
    referralStats(user?.id ?? null),
    creditsLeft(anon),
    anon ? q<Gift>(`select id, paid, redeemed_at from gifts where anon_id=$1 and paid order by created_at desc limit 20`, [anon]) : [],
    myCrushes(anon, user?.id ?? null),
    anon ? q<{ id: string; name: string; n: number }>(
      `select g.id, g.name, (select count(*)::int from friend_group_members x where x.group_id = g.id) as n
         from friend_groups g join friend_group_members m on m.group_id = g.id where m.anon_id = $1 order by m.joined_at desc limit 20`, [anon]) : [],
    user ? ambassadorPanel(user.id).catch(() => null) : null,
  ]);
  if (user) await recordDevice(user.id).catch(() => {});
  const [questions, decisions] = await Promise.all([myQuestions(30), myDecisions(10)]);
  const empty = !skies.length && !years.length && !matches.length && !questions.length && !decisions.length;
  return (
    <main className="me">
      <div>
        <Caption>{user.email ? `Signed in as ${user.email}` : "Saved to your account"}</Caption>
        <Title size="l">My profile</Title>
      </div>
      {empty && (
        <div className="me-empty">
          <p>Nothing here yet. Your Rashi Patra, your year ahead and your matches show up here once you make them.</p>
          <BtnLink href="/?start=1" block glyph="↺">Make my kundli</BtnLink>
        </div>
      )}
      {skiesU.length > 0 && (
        <section className="me-sec"><h2 className="f-title f-title--s">Rashi Patras</h2>
          {skiesU.map((s) => <Link key={s.id} href={`/id/${s.id}`} className="me-row"><b>{s.nick}</b><span>{s.rashi} · {s.nak}</span></Link>)}
        </section>
      )}
      {yearsU.length > 0 && (
        <section className="me-sec"><h2 className="f-title f-title--s">Year-ahead readings</h2>
          {yearsU.map((y) => <Link key={y.id} href={`/forecast/${y.id}`} className="me-row"><b>{y.nick}&apos;s year ahead</b><span>{y.paid ? "All 12 months" : "Preview"}</span></Link>)}
        </section>
      )}
      {questions.length > 0 && (
        <section className="me-sec"><h2 className="f-title f-title--s">Questions</h2>
          {questions.map((x) => <Link key={x.id} href={`/ask/${x.id}`} className="me-row"><b>{x.question}</b><span>{x.nick} · {TOPIC_TITLE[x.topic]} · {x.paid ? "Answered" : "Preview"}</span></Link>)}
        </section>
      )}
      {decisions.length > 0 && (
        <section className="me-sec"><h2 className="f-title f-title--s">Big Decisions reports</h2>
          {decisions.map((x) => <Link key={x.id} href={`/decide/${x.id}`} className="me-row"><b>{x.nick}&apos;s Big Decisions</b><span>{x.paid ? "Full report" : "Preview"}</span></Link>)}
        </section>
      )}
      {matchesU.length > 0 && (
        <section className="me-sec"><h2 className="f-title f-title--s">Matches</h2>
          {matchesU.map((m) => <Link key={m.id} href={`/check/${m.id}`} className="me-row"><b>{m.a_nick} × {m.b_nick}</b><span>{m.unlocked_tier || m.paid ? "Unlocked" : "Sealed"}</span></Link>)}
        </section>
      )}
      {crushes.length > 0 && (
        <section className="me-sec"><h2 className="f-title f-title--s">Anonymous links</h2>
          {crushes.map((c) => <Link key={c.id} href={c.checkId ? `/check/${c.checkId}` : `/id/${c.from}#anon`} className="me-row"><b>From {c.nick}</b><span>{c.status === "matched" ? `Matched with ${c.toNick ?? "them"}` : c.status === "declined" ? "Closed by them" : c.expired ? "Ran out" : "Waiting"}</span></Link>)}
        </section>
      )}
      <section className="me-sec"><h2 className="f-title f-title--s">Friend groups</h2>
        {groups.map((g) => <Link key={g.id} href={`/group/${g.id}`} className="me-row"><b>{g.name}</b><span>{g.n} {g.n === 1 ? "person" : "people"}</span></Link>)}
        <Link href="/group" className="me-row"><b>Make a friend group chart</b><span>Free, 2 to 8 people →</span></Link>
      </section>
      {campus && (
        <section className="me-sec"><h2 className="f-title f-title--s">Campus link</h2>
          <Link href="/ambassador" className="me-row"><b>{campus.stats?.joined ?? 0} joined · {campus.stats?.bought ?? 0} bought</b><span>{campus.stats?.earned ?? 0} match credits earned →</span></Link>
        </section>
      )}
      <section className="me-sec">{gifts.length > 0 && <h2 className="f-title f-title--s">Gifts</h2>}
        {gifts.map((g) => <Link key={g.id} href={`/gift/${g.id}`} className="me-row"><b>A year ahead you gifted</b><span>{g.redeemed_at ? "Opened" : "Not opened yet"}</span></Link>)}
        <Link href="/gift" className="me-row"><b>Gift someone their year ahead</b><span>All twelve months, for a friend →</span></Link>
      </section>
      <ReferPanel link={code ? `${SITE_URL}/r/${code}` : null} stats={stats} credits={credits} />
      <AccountPanel email={user?.email ?? null} signedIn={!!user} status={status} />
      <EntertainmentNote />
    </main>
  );
}
