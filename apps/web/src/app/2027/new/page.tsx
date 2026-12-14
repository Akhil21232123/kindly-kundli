import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { YearQuestions } from "@/components/year/YearQuestions";
import { getCosmicId } from "@/lib/cosmic";
import { ID_RE } from "@/lib/features/input";
import { anonId } from "@/lib/server";

export const metadata: Metadata = { title: "Your 2027", robots: { index: false } };

export default function Page({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  return <Suspense fallback={null}><Questions searchParams={searchParams} /></Suspense>;
}

async function Questions({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  await connection();
  const { c } = await searchParams;
  if (!c || !ID_RE.test(c)) redirect("/2027");
  const row = await getCosmicId(c);
  const anon = await anonId(false);
  if (!row) redirect("/2027");
  if (anon !== row.anon_id) redirect(`/id/${row.id}`);
  return <YearQuestions cosmicId={row.id} nick={row.nick} />;
}
