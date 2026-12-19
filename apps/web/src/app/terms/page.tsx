import type { Metadata } from "next";
import Link from "next/link";
import { Prose, Sec } from "@/components/home/Prose";
import { Mail, PriceList, RefundPolicy } from "@/components/home/legal";
import { BUSINESS_ADDRESS, BUSINESS_NAME } from "@/lib/site/business";
import { DAILY_PASS_DAYS } from "@/lib/pricing";

export const metadata: Metadata = {
  title: "Terms of use",
  description: "The rules for using AstroApocalypse: what is free, what you pay for, accounts, gifts, referrals, the no-refund policy for digital reports and more.",
  alternates: { canonical: "/terms" },
};

export default function Terms() {
  return (
    <Prose kicker="Terms of use" title="Terms of use"
      lede="Short version: real Indian astrology maths, explained in plain English, for fun. Most of it is free. If you want a full report, pay once. Reports are digital and open instantly, so there are no refunds once unlocked."
      updated="16 December 2026">
      <Sec title="Who we are and this agreement">
        <p>AstroApocalypse (the website and its pages) is run by <b>{BUSINESS_NAME}</b>, {BUSINESS_ADDRESS}. By using the site you agree to these terms and to our <Link href="/privacy">privacy policy</Link>. If you don&apos;t agree, please don&apos;t use it.</p>
      </Sec>
      <Sec title="What the readings are">
        <p>Chart positions are computed with standard astronomical methods (see <Link href="/how-we-calculate">how we calculate</Link>), and readings follow classical Jyotish rules. They are interpretation, written up with the help of AI, and AI can make mistakes. Nothing here is professional advice about health, money, legal matters, relationships or marriage; for those, please talk to a qualified person.</p>
      </Sec>
      <Sec title="Who can use it">
        <p>The site is made for adults. If you&apos;re under 18, use it only with a parent or guardian&apos;s okay. When you enter someone else&apos;s birth details, you confirm they would be fine with a just-for-fun check. Nicknames are enough.</p>
      </Sec>
      <Sec title="What's free and what you can buy">
        <PriceList />
        <p>Prices are in Indian rupees and are shown before you pay; Razorpay asks for exactly that amount. Every purchase is a one-time payment. Nothing is a subscription and nothing renews or auto-debits, including the {DAILY_PASS_DAYS}-day pass.</p>
      </Sec>
      <Sec title="Accounts">
        <p>The free parts need no account. Before paying you sign up with Google, so what you buy is kept in your account and opens on any phone you sign in on. Keep your Google account secure; anything bought while signed in to it is treated as yours. You can ask us to delete your account at any time.</p>
      </Sec>
      <Sec title="Payments and delivery">
        <p>Payments are processed by Razorpay (UPI, cards and other methods it offers). We never see your UPI PIN, card or bank details. A full match can be split into two parts or paid by the other person through a pay link; it opens once the full price is paid.</p>
        <p>Everything we sell is digital and opens on screen as soon as the payment is confirmed. See <Link href="/shipping">shipping and delivery</Link>.</p>
      </Sec>
      <Sec id="refunds" title="Cancellation and refunds">
        <RefundPolicy />
      </Sec>
      <Sec title="Gifts, referrals and credits">
        <ul>
          <li><b>Gift a year ahead:</b> the friend who opens your gift link gets their next year ahead in full. A gift can be used once, not on the buyer&apos;s own device. If a gift is refunded, the year it opened is locked again.</li>
          <li><b>Referrals:</b> share your invite link from <Link href="/me#refer">My profile</Link>. When a friend you invited makes their first purchase, you each get one full-match credit. Credits are held for 24 hours and removed if that payment is returned. No self-referrals, one referral per person and device, and at most 10 credits a month.</li>
          <li><b>Campus ambassadors</b> (<Link href="/ambassador">apply here</Link>) get a campus link that works exactly like a referral link, with the same rules and caps. Rewards are match credits; there is no cash or commission.</li>
          <li><b>Credits</b> (from referrals or the 3-match pack) unlock a full match. They have no cash value and can&apos;t be exchanged or transferred.</li>
        </ul>
        <p>We may cancel credits or gifts obtained by abusing these rules.</p>
      </Sec>
      <Sec title="Ask one question and Big Decisions">
        <p>These read tendencies of time from your chart: what a stretch supports and what it asks of you. They never say that something will happen, and they are not advice on health, money, legal matters, relationships or marriage. Make real decisions with people you trust and, where it matters, a qualified professional.</p>
        <p>We don&apos;t answer questions about health or medicine, death, pregnancy, gambling, betting or stocks, legal cases, or another person&apos;s private life, and we may refuse a question that breaks these rules. Remedies are simple and free or nearly free (a mantra, a small charity, a colour, a habit); we never sell gemstones or rituals.</p>
      </Sec>
      <Sec title="Be kind">
        <p>Don&apos;t use the site to harass, shame or threaten anyone, and don&apos;t enter someone&apos;s details to track or monitor them. Send anonymous compatibility links only to people you know, and take &ldquo;Not interested&rdquo; as the answer; links are limited per day and we may block misuse. Don&apos;t scrape, overload or try to break the site, or resell its readings.</p>
        <p>If a conversation about a relationship ever feels unsafe, please reach out to someone you trust or call Tele-MANAS at 14416 (free, 24×7).</p>
      </Sec>
      <Sec title="The content">
        <p>The maths is deterministic: the same details always give the same chart and score. Some text is written by an AI model from those computed facts only, and checked against them; it can still be imperfect. The site&apos;s design, text and code belong to us. You&apos;re welcome to share your own cards and links.</p>
      </Sec>
      <Sec title="Liability">
        <p>We work hard to keep the site accurate and running, but it is provided as it is. To the extent the law allows, we are not liable for decisions you make based on a reading, and our total liability for any claim is limited to the amount you paid us for the report it concerns. Nothing here limits your rights as a consumer under Indian law.</p>
      </Sec>
      <Sec title="Changes, law and disputes">
        <p>We may update these terms; the date below shows the latest version, and purchases are governed by the terms in force when you made them. These terms are governed by the laws of India, and the courts of Bengaluru, Karnataka have jurisdiction.</p>
      </Sec>
      <Sec title="Contact and grievances">
        <p>Questions, payment problems or complaints: <Mail />. We reply within 7 days, and much faster for payment problems. See <Link href="/contact">contact</Link>.</p>
      </Sec>
    </Prose>
  );
}
