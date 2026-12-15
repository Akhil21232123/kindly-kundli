import type { Metadata } from "next";
import Link from "next/link";
import { Prose, Sec } from "@/components/home/Prose";
import { Mail, PriceList, RefundPolicy } from "@/components/home/legal";

export const metadata: Metadata = {
  title: "Terms",
  description: "The rules for using AstroApocalypse, including what you pay for and the 24-hour refund policy.",
  alternates: { canonical: "https://astroapocalypse.com/terms" },
};

export default function Terms() {
  return (
    <Prose kicker="Legal" title="Terms of use" lede="Short version: it's real astrology maths with jokes on top, for adults, for fun. Pay once if you want the full report, and get a full refund within 24 hours if you don't like it." updated="15 December 2026">
      <Sec title="Entertainment only">
        <p>Chart positions are computed with standard astronomical methods (see <Link href="/how-we-calculate">how we calculate</Link>), and the interpretations and roasts are humour. Nothing here is advice about health, money, legal matters, relationships or marriage. Please don&apos;t make real decisions based on it.</p>
      </Sec>
      <Sec title="Who can use it">
        <p>If you're under 18, use AstroApocalypse with a parent or guardian's okay. When you enter someone else&apos;s birth details, you confirm you&apos;re okay using them for a just-for-fun check. Use nicknames if you prefer.</p>
      </Sec>
      <Sec title="What you can buy">
        <p>The compatibility check is free. If you want more, you can unlock one of these, once, for the price shown:</p>
        <PriceList />
        <p>Prices are shown before you pay and the amount Razorpay asks for is the same amount. Payments are processed by Razorpay; we never see your UPI PIN, card or bank details. Nothing is a subscription and nothing renews.</p>
      </Sec>
      <Sec id="refunds" title="Refunds">
        <RefundPolicy />
      </Sec>
      <Sec title="Accounts">
        <p>You don&apos;t need an account for the free parts (your sky, the free match receipt, the 2027 preview, Daily Kalesh). To pay, you sign up first with Google, so what you buy stays with you and opens on any phone you sign in on.</p>
      </Sec>
      <Sec title="Be kind">
        <p>Don&apos;t use the roast features to harass, shame or threaten anyone, and don&apos;t enter someone&apos;s details to track or monitor them.</p>
        <p>If a conversation about a relationship ever feels unsafe, please reach out to someone you trust or call Tele-MANAS at 14416 (free, 24×7).</p>
      </Sec>
      <Sec title="The content">
        <p>Some lines are written by an AI model from computed chart facts only. They can be wrong or not funny; that&apos;s the risk with jokes. The maths is deterministic: the same inputs always give the same score.</p>
      </Sec>
      <Sec title="Contact and grievances">
        <p>AstroApocalypse is run by Apocalypse, Mesa School of Business, Bengaluru, Karnataka, India. Questions, refunds or complaints: <Mail />. We reply within 7 days, and much faster for refunds. See <Link href="/contact">Contact</Link>.</p>
      </Sec>
    </Prose>
  );
}
