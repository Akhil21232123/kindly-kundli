import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { BtnLink, Caption, EntertainmentNote, Title } from "@/components/film";
import { CosmicLoader } from "@/components/loader/CosmicLoader";
import { GiftOpen, GiftShare } from "@/components/share/Gift";
import { YearPay } from "@/components/year/YearPay";
import { getGift, GIFT_ID } from "@/lib/gift";
import { PRICE_TEXT } from "@/lib/pricing";
import { anonId } from "@/lib/server";
import "@/components/share/share.css";

type P = { params: Promise<{ id: string }> };

export const metadata: Metadata = {
  title: "A year ahead, for you",
  description: "Someone gifted you your full year ahead: twelve months from your own birth chart, by Gochar and Dasha.",
  robots: { index: false },
};

export default function Page({ params }: P) {
  return <main className="gf f-grain"><Suspense fallback={<CosmicLoader kind="page" overlay={false} label="Opening the gift" />}><GiftPage params={params} /></Suspense></main>;
}

async function GiftPage({ params }: P) {
  await connection();
  const { id } = await params;
  if (!GIFT_ID.test(id)) notFound();
  const [g, anon] = await Promise.all([getGift(id), anonId(false)]);
  if (!g) notFound();
  const from = g.from_nick;

  if (anon && anon === g.anon_id) {
    if (!g.paid) {
      return (
        <>
          <div><Caption tone="bright">Gift a year ahead{from ? ` · from ${from}` : ""}</Caption><Title size="l">Almost <em>wrapped</em></Title></div>
          <YearPay product="year_gift" targetId={g.id} price={PRICE_TEXT.year} title="Pay for the gift" description="Gift: someone's year ahead" cta="Pay for the gift"
            perks={["A link you send to one person", "Their own birth details, their own chart", "All nine life areas and all twelve months open the moment they make it"]} />
          <BtnLink href="/gift" variant="text">Change the name on it</BtnLink>
          <EntertainmentNote />
        </>
      );
    }
    return (
      <>
        <div><Caption tone="bright">Paid · your gift is ready</Caption><Title size="l">Now <em>send it</em></Title></div>
        <p className="gf-lede">{g.year_id ? "They opened it. Their year ahead is fully open on their phone." : "Send this link to the person. When they open it and make their year ahead, all twelve months open for them. Only one person can use it."}</p>
        {!g.year_id && <GiftShare id={g.id} from={from} />}
        <BtnLink href="/gift" variant="line" block glyph="+">Gift another year ahead</BtnLink>
        <EntertainmentNote />
      </>
    );
  }

  if (!g.paid) {
    return (
      <>
        <div><Caption>Gift a year ahead</Caption><Title size="m">This gift isn&apos;t ready yet</Title></div>
        <p className="gf-lede">Whoever sent it hasn&apos;t finished paying. Ask them to open their link again.</p>
        <BtnLink href="/forecast" block glyph="→">See your year-ahead preview, free</BtnLink>
      </>
    );
  }
  if (g.year_id) {
    const mine = !!anon && anon === g.redeemed_anon;
    return (
      <>
        <div><Caption>Gift a year ahead</Caption><Title size="m">{mine ? <>Your gift is <em>open</em></> : "This gift was already opened"}</Title></div>
        {mine ? <BtnLink href={`/forecast/${g.year_id}`} block glyph="→">Open my year ahead</BtnLink>
          : <><p className="gf-lede">Each gift opens one person&apos;s year ahead. You can still see your own preview free.</p><BtnLink href="/forecast" block glyph="→">See my year-ahead preview</BtnLink></>}
      </>
    );
  }
  return (
    <>
      <div>
        <p className="f-deva" lang="hi">आपका आने वाला साल</p>
        <Caption tone="bright">{from ? `${from} sent you a gift` : "Someone sent you a gift"}</Caption>
        <Title size="l">Your whole <em>year ahead</em>, paid for</Title>
      </div>
      <p className="gf-lede">All twelve months, read from where your Chandra was the night you were born: your best and toughest months, Sade Sati or Dhaiya if it&apos;s really yours, and the dasha periods running next year.</p>
      <ul className="yl-list">
        <li><b>1. Open the gift</b><span>It&apos;s saved on this phone</span></li>
        <li><b>2. Your birth details</b><span>Date, time, city. Only you see them; auto-deleted after 30 days</span></li>
        <li><b>3. Your year opens</b><span>All twelve months, straight away</span></li>
      </ul>
      <GiftOpen id={g.id} />
      <EntertainmentNote />
    </>
  );
}
