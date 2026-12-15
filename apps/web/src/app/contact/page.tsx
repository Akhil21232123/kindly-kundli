import type { Metadata } from "next";
import Link from "next/link";
import { Prose, Sec } from "@/components/home/Prose";
import { Mail } from "@/components/home/legal";

export const metadata: Metadata = {
  title: "Contact",
  description: "Questions, refunds or complaints: how to reach AstroApocalypse.",
  alternates: { canonical: "/contact" },
};

// Business details come from settings (set in Vercel), so nothing here is made up; a line shows only once it's set.
const NAME = process.env.NEXT_PUBLIC_BUSINESS_NAME?.trim();
const ADDRESS = process.env.NEXT_PUBLIC_BUSINESS_ADDRESS?.trim();
const PHONE = process.env.NEXT_PUBLIC_SUPPORT_PHONE?.trim();

export default function Contact() {
  return (
    <Prose kicker="Contact" title="Talk to a human." lede="Refunds, a reading that looks wrong, or anything else: write to us and a person replies." updated="15 December 2026">
      <Sec title="Email">
        <p><Mail />. We reply within 7 days, and much faster for refunds (see the <Link href="/refunds">refund policy</Link>).</p>
      </Sec>
      {(NAME || ADDRESS || PHONE) && (
        <Sec title="Business details">
          {NAME && <p>{NAME}</p>}
          {ADDRESS && <p>{ADDRESS}</p>}
          {PHONE && <p>Phone: <a href={`tel:${PHONE.replace(/\s+/g, "")}`}>{PHONE}</a></p>}
        </Sec>
      )}
      <Sec title="Grievance officer">
        <p>For privacy requests (access, correction or deletion of your data) or complaints, write to <Mail /> with &ldquo;Grievance&rdquo; in the subject.</p>
      </Sec>
    </Prose>
  );
}
