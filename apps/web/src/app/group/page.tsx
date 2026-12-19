import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { CosmicLoader } from "@/components/loader/CosmicLoader";
import { Title } from "@/components/film";
import { GroupCreate } from "@/components/growth/GroupForms";
import { getServerUser } from "@/lib/auth-server";
import { listMySkies } from "@/lib/cosmic";
import { ID_RE } from "@/lib/features/input";
import { GROUP_MAX } from "@/lib/group";
import { anonId } from "@/lib/server";

export const metadata: Metadata = {
  title: "Friend group chart",
  description: "Make a free group chart for 2 to 8 friends: who clicks with whom, and everyone's role, from each person's real birth chart.",
  alternates: { canonical: "/group" },
};

type P = { searchParams: Promise<{ sky?: string }> };

export default function Page(p: P) {
  return <Suspense fallback={<CosmicLoader kind="page" overlay={false} label="Opening" />}><Create {...p} /></Suspense>;
}

async function Create({ searchParams }: P) {
  await connection();
  const [sp, anon, user] = await Promise.all([searchParams, anonId(false), getServerUser().catch(() => null)]);
  const skies = (await listMySkies(anon, user?.id ?? null)).filter((s) => s.own).map((s) => ({ id: s.id, nick: s.nick, rashi: s.rashi }));
  const initial = sp.sky && ID_RE.test(sp.sky) && skies.some((s) => s.id === sp.sky) ? sp.sky : null;
  return (
    <main className="gp duo">
      <header className="gp-head duo-head">
        <p className="f-deva" lang="hi">मित्र मंडली</p>
        <Title size="l">Friend group <em>chart</em></Title>
        <p className="gp-lede">Make a group, send the link to your friends ({GROUP_MAX} people at most), and each adds their own sky. You get a web of who clicks with whom and a role for everyone, all read from real birth charts. Free.</p>
        <p className="gp-muted">Nobody sees anyone&apos;s birth date, time or city. Match scores stay sealed: each pair can open their own full match.</p>
      </header>
      <GroupCreate skies={skies} initial={initial} />
    </main>
  );
}
