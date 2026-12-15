import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { AddSomeone } from "@/components/cosmic/AddSomeone";
import { getCosmicId } from "@/lib/cosmic";
import { ID_RE } from "@/lib/features/input";
import { anonId } from "@/lib/server";

export const metadata: Metadata = { title: "Match with someone", robots: { index: false } };
type P = { params: Promise<{ id: string }> };
export default function Page({ params }: P) { return <main className="contents"><Suspense fallback={null}><Add params={params} /></Suspense></main>; }

async function Add({ params }: P) {
  await connection();
  const { id } = await params;
  if (!ID_RE.test(id)) notFound();
  const row = await getCosmicId(id);
  if (!row) notFound();
  if ((await anonId(false)) !== row.anon_id) redirect(`/v/${id}`);
  return <AddSomeone id={row.id} nick={row.nick} />;
}
