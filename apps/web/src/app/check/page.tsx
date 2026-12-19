import type { Metadata } from "next";
import { EntertainmentNote, Title } from "@/components/film";
import { CheckFlow } from "@/components/check/CheckFlow";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { listMySkies } from "@/lib/cosmic";
import { anonId } from "@/lib/server";
import { PRICE_TEXT } from "@/lib/pricing";
import { MatchExplainer } from "@/components/seo/explainers";

export const metadata: Metadata = {
  title: "Kundli Milan: 36 Guna match from real birth charts",
  description: `Kundli matching from both birth dates, times and cities: the classical 36-point Ashtakoota Guna Milan, Mangal Dosh, Nadi and Bhakoot with cancellations, in plain English. Free match receipt; the exact score and full report ${PRICE_TEXT.match}, for both of you.`,
  alternates: { canonical: "/check" },
};

/** Standalone check form (links from My checks / the menu). Film style over a grained dark ground. */
export default function Page() {
  return (
    <main className="f-grain flex-1">
      <div className="duo mx-auto grid w-full max-w-[520px] gap-6 px-4 pb-16 pt-8 desk:pt-14">
        <div className="duo-head grid gap-3">
          <p className="f-deva" lang="hi">कुंडली मिलान</p>
          <Title size="l">Two birth skies. <em>One receipt.</em></Title>
          <p className="ck-lede">Both your real Chandras on one sky: 36 gunas, Mangal Dosh, Nadi and Bhakoot, roasted for both of you. The score stays sealed until one of you opens it.</p>
        </div>
        <Suspense fallback={null}><MySkies /></Suspense>
        <div id="check"><CheckFlow variant="inline" /></div>
      </div>
      <MatchExplainer />
      <EntertainmentNote />
    </main>
  );
}

/** Already made a sky here? Match from it (no retyping your own details). */
async function MySkies() {
  await connection();
  const skies = (await listMySkies(await anonId(false))).filter((s) => s.own).slice(0, 3);
  if (!skies.length) return null;
  return (
    <nav className="ps-list" style={{ padding: 0 }} aria-label="Match from a sky you made">
      <p className="f-cap">Match from a sky you made</p>
      {skies.map((s) => <Link key={s.id} href={`/id/${s.id}/add`} className="ps-row"><b>{s.nick}</b><span>{s.rashi} · use this →</span></Link>)}
      <p className="f-cap" style={{ marginTop: 12 }}>Or type both people below</p>
    </nav>
  );
}
