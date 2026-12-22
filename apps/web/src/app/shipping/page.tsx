import type { Metadata } from "next";
import Link from "next/link";
import { Prose, Sec } from "@/components/home/Prose";
import { Mail } from "@/components/home/legal";

export const metadata: Metadata = {
  title: "Shipping and delivery",
  description: "Everything AstroApocalypse sells is digital and opens on screen instantly after payment. Nothing is shipped.",
  alternates: { canonical: "/shipping" },
};

export default function Shipping() {
  return (
    <Prose kicker="Shipping and delivery" title="Delivered instantly, on screen." lede="Everything we sell is a digital report. Nothing is shipped, and there are no delivery charges." updated="16 December 2026">
      <Sec title="How you receive it">
        <p>As soon as Razorpay confirms your payment (usually within seconds), the report opens on the same page. It is also kept in your account under <Link href="/me">My profile</Link>, so you can open it again on any phone you sign in on.</p>
        <ul>
          <li><b>Full match:</b> opens for both people on the shared match link.</li>
          <li><b>Your year ahead:</b> opens on your year ahead page.</li>
          <li><b>Gift a year ahead:</b> you get a gift link to send; it opens when your friend makes their year ahead.</li>
          <li><b>Daily Kalesh:</b> the full day report is free and opens on the Daily page.</li>
          <li><b>Kundli in detail:</b> opens on your kundli page. <b>Numerology in detail:</b> opens under your numerology reading.</li>
          <li><b>Ask one question:</b> the answer opens on your question&apos;s page, which only you can see.</li>
          <li><b>Big Decisions report:</b> opens on your report&apos;s page, which only you can see. The written report can take up to a minute to appear.</li>
        </ul>
      </Sec>
      <Sec title="Where we deliver">
        <p>Anywhere with an internet connection. Payments are taken in Indian rupees.</p>
      </Sec>
      <Sec title="If it doesn't open">
        <p>If a report hasn&apos;t opened within 15 minutes of a successful payment, email <Mail /> with your Razorpay payment ID or the page link. We unlock it, or return the payment in full if we can&apos;t. See the <Link href="/refunds">cancellation and refund policy</Link>.</p>
      </Sec>
    </Prose>
  );
}
