import type { Metadata } from "next";
import { Title } from "@/components/film";
import { NumerologyForm } from "@/components/numerology/NumerologyForm";
import { NumerologyExplainer } from "@/components/seo/explainers";

const DESCRIPTION = "Free Indian numerology from your full name and birth date: Mulank, Bhagyank, Chaldean name number and their grahas, read for Life, Love or Business. Includes a business name check and a two-person number match.";
export const metadata: Metadata = {
  title: "Numerology: Mulank, Bhagyank and name number",
  description: DESCRIPTION,
  alternates: { canonical: "/numerology" },
  openGraph: { title: "Numerology · AstroApocalypse", description: DESCRIPTION, url: "/numerology" },
};

export default function Page() {
  return (
    <main className="nm-land duo f-grain">
      <header className="nm-land-h duo-head">
        <p className="f-deva" lang="hi">अंक ज्योतिष</p>
        <Title size="l">Your numbers, <em>read for real.</em></Title>
        <p className="nm-sub">Mulank, Bhagyank and your Chaldean name number, each with its graha. Pick Life, Love or Business. Free, and nothing you type is stored.</p>
      </header>
      <NumerologyForm />
      <NumerologyExplainer />
    </main>
  );
}
