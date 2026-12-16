import type { Metadata } from "next";
import Link from "next/link";
import { Prose, Sec } from "@/components/home/Prose";
import { Mail, RefundPolicy } from "@/components/home/legal";

export const metadata: Metadata = {
  title: "Refunds and cancellations",
  description: "Not happy? Email us within 24 hours of buying for a full refund, no forms. Refunds reach your UPI or card in 5 to 7 working days.",
  alternates: { canonical: "/refunds" },
};

export default function Refunds() {
  return (
    <Prose kicker="Refunds and cancellations" title="Not happy? Get your money back." lede="Email us within 24 hours of buying for a full refund. No forms, no questions." updated="16 December 2026">
      <Sec title="How it works">
        <RefundPolicy />
      </Sec>
      <Sec title="Cancellations">
        <p>Every purchase is a one-time payment for a digital report that opens straight away, so there is no order to cancel and no subscription to stop. If you change your mind, use the 24-hour refund above.</p>
      </Sec>
      <Sec title="Special cases">
        <ul>
          <li><b>Charged but the report didn&apos;t open, or charged twice:</b> email us any time, not only within 24 hours. We open it or refund the extra payment in full.</li>
          <li><b>Split payments:</b> each part is refunded to whoever paid it.</li>
          <li><b>Gifts:</b> refundable within 24 hours like anything else; the year the gift opened is locked again.</li>
          <li><b>Daily Kalesh passes:</b> refundable within 24 hours of buying.</li>
          <li><b>Ask one question and the Big Decisions report:</b> refundable within 24 hours of buying; a refunded answer or report is locked again.</li>
          <li><b>Referral credits</b> earned from a purchase are removed if that purchase is refunded.</li>
        </ul>
      </Sec>
      <Sec title="Questions">
        <p>Write to <Mail />. The same policy is part of our <Link href="/terms#refunds">terms</Link>.</p>
      </Sec>
    </Prose>
  );
}
