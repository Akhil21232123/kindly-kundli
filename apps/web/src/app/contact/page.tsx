import type { Metadata } from "next";
import Link from "next/link";
import { Prose, Sec } from "@/components/home/Prose";
import { Mail } from "@/components/home/legal";
import { BUSINESS_ADDRESS, BUSINESS_NAME, GRIEVANCE_OFFICER } from "@/lib/site/business";

export const metadata: Metadata = {
  title: "Help and contact",
  description: "Payment problems, a reading that looks wrong, privacy requests or complaints: how to reach Apocalypse, the team behind AstroApocalypse.",
  alternates: { canonical: "/contact" },
};

export default function Contact() {
  return (
    <Prose kicker="Help and contact" title="Talk to a human." lede="A payment problem, a reading that looks wrong, or anything else: write to us and a person replies." updated="16 December 2026">
      <Sec title="Email">
        <p><Mail />. We reply within 7 days, and much faster for payment problems. Include your page link or Razorpay payment ID so we can find your order.</p>
      </Sec>
      <Sec title="Quick answers">
        <ul>
          <li><b>Refunds:</b> reports are digital and open instantly, so there are no refunds once unlocked. <Link href="/refunds">Cancellation and refund policy</Link>.</li>
          <li><b>Paid but it didn&apos;t open:</b> refresh the page once, then email us; we unlock it or return the payment. Charged twice? Email us and we return the extra charge.</li>
          <li><b>Lost a reading:</b> sign up with Google and open <Link href="/me">My profile</Link>; skies made on this phone move into your account.</li>
          <li><b>A reading looks wrong:</b> check the birth time and city first (tap Edit on your sky). <Link href="/how-we-calculate">How we calculate</Link>.</li>
          <li><b>Delete my data:</b> email us from your account&apos;s email. <Link href="/privacy#rights">Your rights</Link>.</li>
        </ul>
      </Sec>
      <Sec title="Business details">
        <p>{BUSINESS_NAME} (runs AstroApocalypse)</p>
        <p>{BUSINESS_ADDRESS}</p>
      </Sec>
      <Sec title="Grievance officer">
        <p>{GRIEVANCE_OFFICER ? `${GRIEVANCE_OFFICER}, ` : ""}Grievance Officer, {BUSINESS_NAME}. For privacy requests (access, correction or deletion of your data) or complaints, write to <Mail /> with &ldquo;Grievance&rdquo; in the subject. We acknowledge within 48 hours and aim to resolve within 30 days.</p>
      </Sec>
    </Prose>
  );
}
