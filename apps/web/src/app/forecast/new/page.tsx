import { CosmicLoader } from "@/components/loader/CosmicLoader";
import type { Metadata } from "next";
import { Go } from "@/components/ux/Go";

import { Suspense } from "react";
import { connection } from "next/server";
import { PersonSwitch } from "@/components/cosmic/PersonSwitch";
import { YearStart } from "@/components/year/YearStart";
import { YearWho } from "@/components/year/YearWho";
import { getCosmicId } from "@/lib/cosmic";
import { ID_RE } from "@/lib/features/input";
import { anonId } from "@/lib/server";
import { yearPeople } from "@/lib/year/people";

export const metadata: Metadata = { title: "Your year ahead", robots: { index: false } };
type SP = { searchParams: Promise<{ c?: string; new?: string }> };

export default function Page({ searchParams }: SP) {
  return <main className="contents"><Suspense fallback={<CosmicLoader kind="page" overlay={false} />}><Questions searchParams={searchParams} /></Suspense></main>;
}

/** ?c=<sky> → straight to that person's year ahead (with "change" to switch); no ?c → "Whose year ahead?" (pick or add). */
async function Questions({ searchParams }: SP) {
  await connection();
  const sp = await searchParams;
  const people = await yearPeople();
  if (!sp.c || !ID_RE.test(sp.c)) return <YearWho items={people} form={!people.length || sp.new === "1"} />;
  const row = await getCosmicId(sp.c);
  if (!row) return <Go to="/forecast/new" />;
  if ((await anonId(false)) !== row.anon_id) return <Go to={`/id/${row.id}`} />;
  const items = people.some((p) => p.id === row.id) ? people : [{ id: row.id, nick: row.nick, sub: "", href: `/forecast/new?c=${row.id}` }, ...people];
  return <YearStart cosmicId={row.id} nick={row.nick}
    person={<PersonSwitch label={`${row.nick}'s year ahead`} current={row.id} items={items} newHref="/forecast/new?new=1" title="Whose year ahead?" />} />;
}
