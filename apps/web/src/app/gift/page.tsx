import type { Metadata } from "next";
import Link from "next/link";
import { BtnLink, Caption, EntertainmentNote, Title } from "@/components/film";
import { GiftStart } from "@/components/share/Gift";
import { PRICE_TEXT } from "@/lib/pricing";
import "@/components/share/share.css";

export const metadata: Metadata = {
  title: "Gift a 2027",
  description: "Gift someone their full 2027: twelve months from their own birth chart, by Gochar and Dasha.",
  alternates: { canonical: "/gift" },
};

export default function Page() {
  return (
    <main className="gf f-grain">
      <div>
        <p className="f-deva" lang="hi">उपहार</p>
        <Title size="l">Gift a <em>2027</em></Title>
      </div>
      <p className="gf-lede">Pay once and send a link. Your friend opens it, enters their own birth details, and their whole 2027 opens: all twelve months, best and toughest, Sade Sati if it&apos;s really theirs, their dasha periods.</p>
      <ul className="yl-list">
        <li><b>You never need their birth details</b><span>They enter them; you don&apos;t see them</span></li>
        <li><b>One link, one person</b><span>The first 2027 they make opens in full</span></li>
        <li><b>{PRICE_TEXT.year}, one time</b><span>Same price as their own unlock. Opens instantly; no refunds once unlocked</span></li>
      </ul>
      <GiftStart />
      <Caption>Want your own instead? <Link href="/2027">Your 2027</Link></Caption>
      <BtnLink href="/me" variant="text">Gifts you sent live in My skies</BtnLink>
      <EntertainmentNote />
    </main>
  );
}
