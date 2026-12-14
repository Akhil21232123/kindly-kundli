import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { Button, Skeleton } from "@/components/ds";
import SquadForm from "@/components/extras/SquadForm";
import { Disclaimer, Hl, Hero, LandingGrid, Page, Panel, Strip } from "@/components/extras/ui";
import { getMembers, getSquad, joinLocked, SQUAD_MAX } from "@/lib/features/squad";
import { anonId } from "@/lib/server";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata(): Promise<Metadata> {
  return { title: "Join the squad | AstroApocalypse", robots: { index: false } };
}

async function JoinView({ params }: Props) {
  const { id } = await params;
  const s = await getSquad(id);
  if (!s) notFound();
  const members = await getMembers(id);
  const me = await anonId(false);
  if (me && members.some((m) => m.anon_id === me)) redirect(`/squad/${id}`);
  const closed = (await joinLocked(s)) || members.length >= SQUAD_MAX;
  const creator = members[0]?.nick ?? "Someone";

  if (closed) {
    return (
      <div className="mx-auto max-w-[560px]">
        <Panel label={`Squad № ${s.id}`} id={members.length >= SQUAD_MAX ? "FULL" : "UNLOCKED"}>
          <h1 className="x-h2">This squad is {members.length >= SQUAD_MAX ? "full" : "already unlocked"}.</h1>
          <p className="x-body x-2">Start your own and find out who the Drama Starter is.</p>
          <Button href="/squad" variant="primary" size="L" block>Start a squad</Button>
          <Button href={`/squad/${id}`} variant="tertiary" block iconRight={false}>See the squad</Button>
        </Panel>
      </div>
    );
  }

  const hero = (
    <div className="space-y-10">
      <Hero kicker={<>Squad invite · from <b>{creator}</b></>} title={<>{creator} wants you in <Hl>{s.name}</Hl></>}
        lede="Add your own details to find your role. Squad mates only ever see your nickname." />
      <table className="x-table">
        <caption>TAB. 01 — Already in · {members.length}/{SQUAD_MAX}</caption>
        <thead><tr><th>№</th><th>Nickname</th><th className="num">Status</th></tr></thead>
        <tbody>
          {Array.from({ length: SQUAD_MAX }, (_, i) => (
            <tr key={i}><td className="x-muted">{String(i + 1).padStart(2, "0")}</td><td>{members[i]?.nick ?? <span className="x-muted">Your seat?</span>}</td><td className="num">{members[i] ? "JOINED" : <span className="x-muted">OPEN</span>}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  );
  return <LandingGrid hero={hero} form={<SquadForm mode="join" squadId={id} />} />;
}

export default function JoinPage(props: Props) {
  return (
    <Page>
      <Strip n="SQ" name="Squad invite" right="IST" className="mb-8 desk:mb-12" />
      <Suspense fallback={<LandingGrid hero={<Skeleton height={320} radius={0} />} form={<Skeleton height={640} radius={0} />} />}>
        <JoinView {...props} />
      </Suspense>
      <Disclaimer />
    </Page>
  );
}
