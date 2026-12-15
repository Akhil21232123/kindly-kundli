import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { PersonSwitch } from "@/components/cosmic/PersonSwitch";
import { YearQuestions } from "@/components/year/YearQuestions";
import { YearWho } from "@/components/year/YearWho";
import { getCosmicId } from "@/lib/cosmic";
import { ID_RE } from "@/lib/features/input";
import { anonId } from "@/lib/server";
import { yearPeople } from "@/lib/year/people";

export const metadata: Metadata = { title: "Your 2027", robots: { index: false } };
type SP = { searchParams: Promise<{ c?: string; new?: string }> };

export default function Page({ searchParams }: SP) {
  return <main className="contents"><Suspense fallback={null}><Questions searchParams={searchParams} /></Suspense></main>;
}

/** ?c=<sky> → the four questions for that person (with "change" to switch); no ?c → "Whose 2027?" (pick or add). */
async function Questions({ searchParams }: SP) {
  await connection();
  const sp = await searchParams;
  const people = await yearPeople();
  if (!sp.c || !ID_RE.test(sp.c)) return <YearWho items={people} form={!people.length || sp.new === "1"} />;
  const row = await getCosmicId(sp.c);
  if (!row) redirect("/2027/new");
  if ((await anonId(false)) !== row.anon_id) redirect(`/id/${row.id}`);
  const items = people.some((p) => p.id === row.id) ? people : [{ id: row.id, nick: row.nick, sub: "", href: `/2027/new?c=${row.id}` }, ...people];
  return <YearQuestions cosmicId={row.id} nick={row.nick}
    person={<PersonSwitch label={`${row.nick}'s 2027`} current={row.id} items={items} newHref="/2027/new?new=1" title="Whose 2027?" />} />;
}
