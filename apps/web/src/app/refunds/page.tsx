import type { Metadata } from "next";
import Link from "next/link";
import { Prose, Sec } from "@/components/home/Prose";
import { Mail, RefundPolicy } from "@/components/home/legal";

export const metadata: Metadata = {
  title: "Refunds | AstroApocalypse",
  description: "Not happy? Email us within 24 hours of buying for a full refund. No forms.",
  alternates: { canonical: "https://astroapocalypse.com/refunds" },
};

export default function Refunds() {
  return (
    <Prose kicker="Refund policy" title="Not happy? Get your money back." lede="Email us within 24 hours of buying for a full refund. No forms, no questions." updated="10 December 2026">
      <Sec title="How it works">
        <RefundPolicy />
      </Sec>
      <Sec title="Questions">
        <p>Write to <Mail />. The same policy is part of our <Link href="/terms#refunds">terms</Link>.</p>
      </Sec>
    </Prose>
  );
}
