import type { Metadata } from "next";
import { Go } from "@/components/ux/Go";
import { CosmicLoader } from "@/components/loader/CosmicLoader";
import { Suspense } from "react";
import { connection } from "next/server";
import { BtnLink, Title } from "@/components/film";
import { YearOrrery } from "@/components/year/YearOrrery";
import { PRICE_TEXT } from "@/lib/pricing";
import { q } from "@/lib/db";
import { anonId } from "@/lib/server";

export const metadata: Metadata = { title: "Your 2027", description: "Your 2027 by Gochar from your Chandra, Sade Sati / Dhaiya and your dasha periods. Free preview." };

export default function Page() {
  return <Suspense fallback={<main className="yl f-grain"><CosmicLoader kind="page" overlay={false} label="Finding your 2027" /></main>}><Pick /></Suspense>;
}

async function Pick() {
  await connection();
  const anon = await anonId(false);
  if (anon) {
    const y = (await q<{ id: string }>(`select id from years where anon_id=$1 order by created_at desc limit 1`, [anon]))[0];
    if (y) return <main className="yl f-grain"><Go to={`/2027/${y.id}`} label="Opening your 2027" /></main>;
    const c = (await q<{ id: string }>(`select id from cosmic_ids where anon_id=$1 and from_id is null order by created_at desc limit 1`, [anon]))[0]; // own sky, not someone they added
    if (c) return <main className="yl f-grain"><Go to={`/2027/new?c=${c.id}`} label="Opening your 2027" /></main>;
  }
  return (
    <main className="yl f-grain">
      <div className="yl-orrery"><YearOrrery /></div>
      <div className="yl-body">
        <p className="f-deva" lang="hi">आपका 2027</p>
        <Title size="l">Your 2027, <em>month by month.</em></Title>
        <p className="yl-sub">Read from where your Chandra was the night you were born, and where Shani, Guru, Rahu and Ketu move across it next year.</p>
        <ul className="yl-list">
          <li><b>Your best and toughest months</b><span>Gochar from your Chandra, with vedha checked</span></li>
          <li><b>Sade Sati or Dhaiya</b><span>Only if it&apos;s actually yours, with the dates</span></li>
          <li><b>Your dasha periods</b><span>Which Mahadasha and Antardasha run in 2027</span></li>
        </ul>
        <BtnLink href="/2027/new" block glyph="↺">Start with my birth details</BtnLink>
        <p className="yl-fine">Free preview · all twelve months {PRICE_TEXT.year} · takes about 40 seconds</p>
      </div>
    </main>
  );
}
