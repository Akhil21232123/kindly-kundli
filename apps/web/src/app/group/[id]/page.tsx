import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { CosmicLoader } from "@/components/loader/CosmicLoader";
import { BtnLink, Caption, EntertainmentNote, Title } from "@/components/film";
import { GroupWeb, TONE } from "@/components/growth/GroupWeb";
import { GroupJoin, GroupLeave, GroupMatch } from "@/components/growth/GroupForms";
import { ShareKit } from "@/components/share/ShareKit";
import { getServerUser } from "@/lib/auth-server";
import { listMySkies } from "@/lib/cosmic";
import { getGroup, GROUP_MAX, GROUP_MIN, groupView } from "@/lib/group";
import { anonId } from "@/lib/server";

type P = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { id } = await params;
  const g = await getGroup(id);
  if (!g) return { title: "Group not found", robots: { index: false } };
  return { title: `${g.name}: friend group chart`, description: `Add your sky to ${g.name}: who clicks with whom, and everyone's role, from real birth charts. Free.`, robots: { index: false } };
}

export default function Page(p: P) {
  return <Suspense fallback={<CosmicLoader kind="page" overlay={false} label="Reading the group" />}><Group {...p} /></Suspense>;
}

async function Group({ params }: P) {
  await connection();
  const { id } = await params;
  const g = await getGroup(id);
  if (!g) notFound();
  const [anon, user] = await Promise.all([anonId(false), getServerUser().catch(() => null)]);
  const v = await groupView(g, anon);
  const skies = v.me === null ? (await listMySkies(anon, user?.id ?? null)).filter((s) => s.own).map((s) => ({ id: s.id, nick: s.nick, rashi: s.rashi })) : [];
  const n = v.members.length;
  const nick = (i: number) => v.members[i].nick;
  const mine = v.me === null ? [] : v.edges.filter((e) => e.a === v.me || e.b === v.me);
  const others = v.edges.filter((e) => !mine.includes(e));
  const pair = (e: (typeof v.edges)[number]) => (
    <li key={`${e.a}-${e.b}`} className="gp-pair" data-tone={e.edge.tone}>
      <h3>{nick(e.a)} × {nick(e.b)} <span>{e.edge.type} · {TONE[e.edge.tone].label}</span></h3>
      <p>{e.edge.line ?? e.edge.rule}</p>
      {v.me !== null && (e.a === v.me || e.b === v.me) && <GroupMatch id={g.id} other={e.a === v.me ? e.b : e.a} nick={nick(e.a === v.me ? e.b : e.a)} />}
    </li>
  );
  return (
    <main className="gp">
      <header className="gp-head">
        <Caption tone="bright">Friend group chart · {n} of {GROUP_MAX}</Caption>
        <Title size="l">{g.name}</Title>
        <p className="gp-lede">{n < GROUP_MIN ? "Just you so far. Send the link to your friends: the web fills in as each one adds their sky." : "Who clicks with whom, read from where each person's grahas sit. Lines show the strongest link between two charts; tap your own pairs to open the full match."}</p>
      </header>

      {n >= GROUP_MIN && <GroupWeb v={v} />}

      {v.me === null && !v.full && <GroupJoin id={g.id} name={g.name} skies={skies} />}
      {v.me === null && v.full && <Caption>This group is full.</Caption>}

      <ShareKit quiet card={`/api/group/${g.id}/card`} path={`/group/${g.id}`} surface="group" title="Invite the group" waLabel="Send on WhatsApp"
        text={`Add your sky to ${g.name} on AstroApocalypse: who clicks with whom in our group, from our real birth charts. Free:`} />

      <section className="gp-head" aria-labelledby="roles-t">
        <h2 id="roles-t" className="gp-h2">Everyone&apos;s role</h2>
        <div className="gp-roles">
          {v.members.map((m) => (
            <div key={m.i} className="gp-role">
              <b>{m.nick}{v.me === m.i ? " (you)" : ""}</b>
              <em>{m.role.name}</em>
              <p>{m.role.line}</p>
              <small>{m.rashi} Chandra · {m.role.why}</small>
            </div>
          ))}
        </div>
      </section>

      {v.edges.length > 0 && (
        <section className="gp-head" aria-labelledby="pairs-t">
          <h2 id="pairs-t" className="gp-h2">Every pair</h2>
          <p className="gp-muted">No scores here: each pair&apos;s score out of 36 stays sealed until that pair opens their own full match.</p>
          <ul className="gp-pairs" style={{ listStyle: "none", padding: 0, margin: 0 }}>{mine.map(pair)}{others.map(pair)}</ul>
        </section>
      )}

      {v.me !== null && <GroupLeave id={g.id} />}
      {v.me === null && <BtnLink href="/group" variant="text">Make my own group</BtnLink>}
      <EntertainmentNote />
    </main>
  );
}
