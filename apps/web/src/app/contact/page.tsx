import type { Metadata } from "next";
import Link from "next/link";
import { Prose, Sec } from "@/components/home/Prose";
import { Mail } from "@/components/home/legal";

export const metadata: Metadata = {
  title: "Contact",
  description: "Questions, refunds or complaints: how to reach Apocalypse, the team behind AstroApocalypse.",
  alternates: { canonical: "/contact" },
};

// Owner (15 Dec): business name "Apocalypse", Mesa School of Business address, no phone line. Env can override.
const NAME = process.env.NEXT_PUBLIC_BUSINESS_NAME?.trim() || "Apocalypse";
const ADDRESS = process.env.NEXT_PUBLIC_BUSINESS_ADDRESS?.trim() || "Mesa School of Business, Bengaluru, Karnataka, India";

export default function Contact() {
  return (
    <Prose kicker="Contact" title="Talk to a human." lede="Refunds, a reading that looks wrong, or anything else: write to us and a person replies." updated="15 December 2026">
      <Sec title="Email">
        <p><Mail />. We reply within 7 days, and much faster for refunds (see the <Link href="/refunds">refund policy</Link>).</p>
      </Sec>
      <Sec title="Business details">
        <p>{NAME} (runs AstroApocalypse)</p>
        <p>{ADDRESS}</p>
      </Sec>
      <Sec title="Grievance officer">
        <p>For privacy requests (access, correction or deletion of your data) or complaints, write to <Mail /> with &ldquo;Grievance&rdquo; in the subject.</p>
      </Sec>
    </Prose>
  );
}
