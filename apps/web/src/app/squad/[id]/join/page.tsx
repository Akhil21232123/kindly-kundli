import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { Button, Card, Mascot, Skeleton } from "@/components/ds";
import { HeroMascot } from "@/components/extras/HeroMascot";
import SquadForm from "@/components/extras/SquadForm";
import { Disclaimer, Gold, Hero, LandingGrid, Page } from "@/components/extras/ui";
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

  const hero = (
    <div className="flex flex-col items-center text-center desk:items-start desk:text-left">
      <HeroMascot pose="wait" className="mb-5 desk:mb-8" />
      <Hero kicker="Squad invite" title={<>{creator} wants you in <Gold>{s.name}</Gold></>}
        lede={`${members.length} in so far: ${members.map((m) => m.nick).join(", ")}. Add your own details to find your role.`} />
    </div>
  );

  if (closed) {
    return (
      <div className="mx-auto max-w-[560px]">
        <Card elevation={3} className="space-y-4 text-center">
          <div className="flex justify-center"><Mascot pose="error" size={112} /></div>
          <h1 className="t-h3">This squad is {members.length >= SQUAD_MAX ? "full" : "already unlocked"}.</h1>
          <p className="t-body text-secondary">Start your own and find out who the Drama Starter is.</p>
          <Button href="/squad" variant="primary" size="L" block>Start a squad</Button>
          <Button href={`/squad/${id}`} variant="tertiary" block iconRight={false}>See the squad</Button>
        </Card>
      </div>
    );
  }
  return <LandingGrid hero={hero} form={<SquadForm mode="join" squadId={id} />} />;
}

export default function JoinPage(props: Props) {
  return (
    <Page>
      <Suspense fallback={<LandingGrid hero={<Skeleton height={320} radius={24} />} form={<Skeleton height={640} radius={24} />} />}>
        <JoinView {...props} />
      </Suspense>
      <Disclaimer />
    </Page>
  );
}
