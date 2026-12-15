/**
 * "My skies": everything this person made, from the database: their Rashi Patras, 2027 readings and matches.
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

export const metadata: Metadata = { title: "My skies", robots: { index: false } };

type Props = { searchParams: Promise<{ auth?: string }> };

export default function Page({ searchParams }: Props) {
  return <Suspense fallback={<CosmicLoader kind="page" overlay={false} label="Gathering your skies" />}><Me searchParams={searchParams} /></Suspense>;
}

type Sky = { id: string; nick: string; nak: string; rashi: string; created_at: string };
type Yr = { id: string; nick: string; paid: boolean };
type Gift = { id: string; paid: boolean; redeemed_at: string | null };
type Match = { id: string; a_nick: string; b_nick: string; mode: string; unlocked_tier: string | null; paid: boolean; created_at: string };

async function Me({ searchParams }: Props) {
  await connection();
  const sp = await searchParams;
  const status = sp.auth === "ok" ? "ok" : sp.auth === "failed" ? "failed" : null;
  const [anon, user] = await Promise.all([anonId(false), getServerUser().catch(() => null)]);
  const who = `(anon_id = $1 or (user_id is not null and user_id = $2))`;
  const args = [anon ?? "-", user?.id ?? null];
  const [skies, years, matches] = anon || user ? await Promise.all([
    q<Sky>(`select id, nick, chart->'moon'->>'nakshatra' as nak, chart->'moon'->>'rashi' as rashi, created_at from cosmic_ids where ${who} order by created_at desc limit 50`, args),
    q<Yr>(`select y.id, c.nick, y.paid from years y join cosmic_ids c on c.id = y.cosmic_id where (y.anon_id = $1 or (y.user_id is not null and y.user_id = $2)) order by y.created_at desc limit 50`, args),
    // Also matches someone else made with one of my skies (through my invite link): they open for both people.
    q<Match>(`select id, a_nick, b_nick, mode, unlocked_tier, paid, created_at from scans where ${who}
      or a_cosmic_id in (select id from cosmic_ids where ${who}) or b_cosmic_id in (select id from cosmic_ids where ${who})
      order by created_at desc limit 50`, args),
  ]) : [[], [], []];
  const [code, stats, credits, gifts] = await Promise.all([
    user ? getOrCreateCode(user.id).catch(() => null) : null,
    referralStats(user?.id ?? null),
    creditsLeft(anon),
    anon ? q<Gift>(`select id, paid, redeemed_at from gifts where anon_id=$1 and paid order by created_at desc limit 20`, [anon]) : [],
  ]);
  if (user) await recordDevice(user.id).catch(() => {});
  const empty = !skies.length && !years.length && !matches.length;
  return (
    <main className="me">
      <div>
        <Caption>{user ? "Saved to your account" : "Saved on this phone"}</Caption>
        <Title size="l">My skies</Title>
      </div>
      {empty && (
        <div className="me-empty">
          <p>Nothing here yet. Your Rashi Patra, your 2027 and your matches show up here once you make them.</p>
          <BtnLink href="/?start=1" block glyph="↺">Rewind my sky</BtnLink>
        </div>
      )}
      {skies.length > 0 && (
        <section className="me-sec"><h2 className="f-title f-title--s">Rashi Patras</h2>
          {skies.map((s) => <Link key={s.id} href={`/id/${s.id}`} className="me-row"><b>{s.nick}</b><span>{s.rashi} · {s.nak}</span></Link>)}
        </section>
      )}
      {years.length > 0 && (
        <section className="me-sec"><h2 className="f-title f-title--s">2027 readings</h2>
          {years.map((y) => <Link key={y.id} href={`/2027/${y.id}`} className="me-row"><b>{y.nick}&apos;s 2027</b><span>{y.paid ? "All 12 months" : "Preview"}</span></Link>)}
        </section>
      )}
      {matches.length > 0 && (
        <section className="me-sec"><h2 className="f-title f-title--s">Matches</h2>
          {matches.map((m) => <Link key={m.id} href={`/check/${m.id}`} className="me-row"><b>{m.a_nick} × {m.b_nick}</b><span>{m.unlocked_tier || m.paid ? "Unlocked" : "Sealed"}</span></Link>)}
        </section>
      )}
      <section className="me-sec">{gifts.length > 0 && <h2 className="f-title f-title--s">Gifts</h2>}
        {gifts.map((g) => <Link key={g.id} href={`/gift/${g.id}`} className="me-row"><b>A 2027 you gifted</b><span>{g.redeemed_at ? "Opened" : "Not opened yet"}</span></Link>)}
        <Link href="/gift" className="me-row"><b>Gift someone their 2027</b><span>All twelve months, for a friend →</span></Link>
      </section>
      <ReferPanel link={code ? `${SITE_URL}/r/${code}` : null} stats={stats} credits={credits} />
      <AccountPanel email={user?.email ?? null} signedIn={!!user} status={status} />
      <EntertainmentNote />
    </main>
  );
}
