import type { Metadata } from "next";
import { CosmicLoader } from "@/components/loader/CosmicLoader";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { InviteView } from "@/components/cosmic/InviteView";
import { getCosmicId, idView } from "@/lib/cosmic";
import { ID_RE } from "@/lib/features/input";
import { anonId, track } from "@/lib/server";

type P = { params: Promise<{ id: string }>; searchParams: Promise<{ r?: string; ch?: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { id } = await params;
  const row = ID_RE.test(id) ? await getCosmicId(id) : null;
  if (!row) return { title: "Invite not found", robots: { index: false } };
  return { title: `Match your sky with ${row.nick}`, description: `${row.nick} wants to match skies with you: 36-point Guna Milan, both your real birth skies, and a roast for you both. Free.`, robots: { index: false } };
}

export default function Page(p: P) { return <main className="contents"><Suspense fallback={<CosmicLoader kind="page" overlay={false} label="Opening the invite" />}><Invite {...p} /></Suspense></main>; }

async function Invite({ params, searchParams }: P) {
  await connection();
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  if (!ID_RE.test(id)) notFound();
  const row = await getCosmicId(id);
  if (!row) notFound();
  const anon = await anonId(false);
  if (anon && anon === row.anon_id) redirect(`/id/${id}/add`);
  await track("invite_opened", { anon, scanId: id, props: { ch: sp.ch ?? null } });
  const v = await idView(row, null);
  return <InviteView v={v} rel={sp.r && /^[a-z]{2,12}$/.test(sp.r) ? sp.r : "crush"} />;
}
