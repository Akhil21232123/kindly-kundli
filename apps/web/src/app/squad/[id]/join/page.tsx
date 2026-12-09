import Logo from "@/components/Logo";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import Disclaimer from "@/components/features/Disclaimer";
import SquadForm from "@/components/features/SquadForm";
import { anonId } from "@/lib/server";
import { getMembers, getSquad, joinLocked, SQUAD_MAX } from "@/lib/features/squad";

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

  return (
    <main className="mx-auto w-full max-w-md space-y-6 px-5 pb-16 pt-6">
      <Logo />
      <section className="rise text-center">
        <div className="text-xs uppercase tracking-widest text-haldi">Squad invite</div>
        <h1 className="mt-2 font-display text-[34px] font-extrabold leading-[1.05]">{creator} wants you in <span className="text-haldi">{s.name}</span></h1>
        <p className="mt-3 text-cream/75">{members.length} in so far: {members.map((m) => m.nick).join(", ")}. Add your own details to find your role.</p>
      </section>
      {closed ? (
        <div className="card space-y-3 p-5 text-center">
          <p>This squad is {members.length >= SQUAD_MAX ? "full" : "already unlocked"}. Start your own!</p>
          <a href="/squad" className="btn-primary">Start a squad</a>
          <a href={`/squad/${id}`} className="block text-sm underline">See the squad</a>
        </div>
      ) : <SquadForm mode="join" squadId={id} />}
      <Disclaimer />
    </main>
  );
}

export default function Page(props: Props) {
  return (
    <Suspense fallback={<main className="mx-auto max-w-md p-8 text-center text-cream/70">Loading the squad…</main>}>
      <JoinView {...props} />
    </Suspense>
  );
}
