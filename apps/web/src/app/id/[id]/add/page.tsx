import { CosmicLoader } from "@/components/loader/CosmicLoader";
import type { Metadata } from "next";
import { Go } from "@/components/ux/Go";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { AddSomeone } from "@/components/cosmic/AddSomeone";
import { PersonSwitch } from "@/components/cosmic/PersonSwitch";
import { getServerUser } from "@/lib/auth-server";
import { getCosmicId, listMySkies } from "@/lib/cosmic";
import { ID_RE } from "@/lib/features/input";
import { anonId } from "@/lib/server";

export const metadata: Metadata = { title: "Match with someone", robots: { index: false } };
type P = { params: Promise<{ id: string }> };
export default function Page({ params }: P) { return <main className="contents"><Suspense fallback={<CosmicLoader kind="page" overlay={false} />}><Add params={params} /></Suspense></main>; }

async function Add({ params }: P) {
  await connection();
  const { id } = await params;
  if (!ID_RE.test(id)) notFound();
  const row = await getCosmicId(id);
  if (!row) notFound();
  const anon = await anonId(false);
  if (anon !== row.anon_id) return <Go to={`/v/${id}`} />;
  // "Matching as Riya · change": match from any sky this person made, or make a new one
  const skies = await listMySkies(anon, (await getServerUser())?.id ?? null);
  const items = skies.map((s) => ({ id: s.id, nick: s.nick, sub: s.rashi, href: `/id/${s.id}/add` }));
  return <AddSomeone id={row.id} nick={row.nick}
    who={<PersonSwitch label={`Matching as ${row.nick}`} current={row.id} items={items} newHref="/?start=1" title="Match as who?" />} />;
}
