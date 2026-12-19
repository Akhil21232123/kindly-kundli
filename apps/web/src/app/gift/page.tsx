import type { Metadata } from "next";
import Link from "next/link";
import { BtnLink, Caption, EntertainmentNote, Title } from "@/components/film";
import { GiftStart } from "@/components/share/Gift";
import { PRICE_TEXT } from "@/lib/pricing";
import "@/components/share/share.css";

export const metadata: Metadata = {
  title: "Gift a year ahead",
  description: "Gift someone their full year ahead: twelve months from their own birth chart, by Gochar and Dasha.",
  alternates: { canonical: "/gift" },
};

export default function Page() {
  return (
    <main className="gf duo f-grain">
      <div className="duo-head grid gap-3">
        <p className="f-deva" lang="hi">उपहार</p>
        <Title size="l">Gift a <em>year ahead</em></Title>
        <p className="gf-lede">Pay once and send a link. Your friend opens it, enters their own birth details, and their whole year ahead opens: all twelve months, best and toughest, Sade Sati if it&apos;s really theirs, their dasha periods.</p>
      </div>
      <ul className="yl-list">
        <li><b>You never need their birth details</b><span>They enter them; you don&apos;t see them</span></li>
        <li><b>One link, one person</b><span>The first year ahead they make opens in full</span></li>
        <li><b>{PRICE_TEXT.year}, one time</b><span>Same price as their own unlock. Opens instantly; no refunds once unlocked</span></li>
      </ul>
      <GiftStart />
      <Caption>Want your own instead? <Link href="/forecast">Your year ahead</Link></Caption>
      <BtnLink href="/me" variant="text">Gifts you sent live in My profile</BtnLink>
      <EntertainmentNote />
    </main>
  );
}
