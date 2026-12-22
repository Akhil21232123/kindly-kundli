import type { Metadata } from "next";
import Link from "next/link";
import { Prose, Sec } from "@/components/home/Prose";
import { Mail, RefundPolicy } from "@/components/home/legal";

export const metadata: Metadata = {
  title: "Cancellation and refund policy",
  description: "All purchases are digital reports delivered instantly, so there are no refunds or cancellations once a report is unlocked. Charged but it didn't unlock, or charged twice? We put it right.",
  alternates: { canonical: "/refunds" },
};

export default function Refunds() {
  return (
    <Prose kicker="Cancellation and refund policy" title="Digital, instant, final." lede="Every purchase is a digital report delivered the moment you pay, so there are no refunds or cancellations once it is unlocked." updated="16 December 2026">
      <Sec title="The policy">
        <RefundPolicy />
      </Sec>
      <Sec title="Before you pay">
        <p>You can see what you get before paying: your sky, the match receipt, the year-ahead preview, the Daily meter and the Ask strength are free, and every paid report lists what is inside. Check your birth date, time and city first; a report is computed from exactly what you enter.</p>
      </Sec>
      <Sec title="Special cases">
        <ul>
          <li><b>Split payments:</b> each part is a separate payment. If one part is charged twice or fails, that part is put right for whoever paid it.</li>
          <li><b>Kundli in detail, Numerology in detail, Gifts, Ask one question and Big Decisions (and Daily passes bought earlier):</b> the same policy applies. They open instantly and can&apos;t be refunded or cancelled once unlocked.</li>
          <li><b>Referral credits</b> earned from a purchase are removed if that payment is ever returned.</li>
        </ul>
      </Sec>
      <Sec title="Questions">
        <p>Write to <Mail />. The same policy is part of our <Link href="/terms#refunds">terms</Link>.</p>
      </Sec>
    </Prose>
  );
}
