import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Prose, Sec } from "@/components/home/Prose";
import { JsonLd } from "@/components/seo/JsonLd";
import { NAKSHATRAS, RASHI_LIST } from "@/lib/guide/data";

/** One page per rashi (25 Dec): the sidereal sign's fixed facts and the nakshatras inside it. */
export function generateStaticParams() {
  return RASHI_LIST.map((r) => ({ slug: r.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const r = RASHI_LIST.find((x) => x.slug === slug);
  if (!r) return {};
  return {
    title: `${r.name} rashi (${r.en}): lord, element and nakshatras`,
    description: `${r.name} (${r.deva}) is rashi ${r.i + 1} of 12 in sidereal Vedic astrology, roughly ${r.en}. Lord ${r.lord}, ${r.element} element, ${r.modality}. Nakshatras: ${r.naks.join(", ")}.`,
    alternates: { canonical: `/rashi/${r.slug}` },
  };
}

export default async function RashiPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const r = RASHI_LIST.find((x) => x.slug === slug);
  if (!r) notFound();
  const prev = RASHI_LIST[(r.i + 11) % 12], next = RASHI_LIST[(r.i + 1) % 12];
  const faq: [string, string][] = [
    [`What is ${r.name} rashi?`, `${r.name} is the ${r.i + 1}${["st", "nd", "rd"][r.i] ?? "th"} of the 12 rashis, ${r.i * 30}° to ${(r.i + 1) * 30}° of the sidereal zodiac. Its symbol is ${r.symbol} and its lord is ${r.lord}.`],
    [`Is ${r.name} the same as ${r.en}?`, `Roughly, but not exactly. Vedic astrology uses the sidereal zodiac (Lahiri ayanamsa), which today sits about 24° behind the tropical zodiac of Western horoscopes. So many people with Chandra or Surya in ${r.en} in Western astrology are in the rashi before it in Jyotish.`],
    [`Which nakshatras are in ${r.name}?`, `${r.naks.join(", ")}.`],
    [`What is my rashi?`, `In India "your rashi" usually means your Chandra rashi: the sign the Moon was in when you were born. It needs your birth date and city. AstroApocalypse works it out for free.`],
  ];
  return (
    <>
      <Prose kicker={`Rashi ${r.i + 1} of 12 · ${r.deva}`} title={`${r.name} rashi`}
        lede={`${r.name} (${r.en}) runs from ${r.i * 30}° to ${(r.i + 1) * 30}° of the sidereal zodiac. Lord ${r.lord}, ${r.element} element, ${r.modality}.`}>
        <Sec id="facts" title="At a glance">
          <dl className="gd-facts">
            {([["Devanagari", r.deva], ["Western name", r.en], ["Lord", r.lord], ["Element", r.element], ["Nature", r.modality], ["Symbol", r.symbol]] as [string, string][]).map(([k, v]) => (
              <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
            ))}
          </dl>
        </Sec>
        <Sec id="naks" title={`Nakshatras in ${r.name}`}>
          <ul className="gd-list">
            {NAKSHATRAS.filter((n) => n.rashis.includes(r.name)).map((n) => (
              <li key={n.slug}><Link href={`/nakshatra/${n.slug}`}><b>{n.name}</b></Link> · padas {n.padas.filter((p) => p.rashi === r.name).map((p) => p.n).join(", ")} · ruled by {n.lord}</li>
            ))}
          </ul>
        </Sec>
        <Sec id="faq" title="Questions">
          {faq.map(([q, a]) => <div key={q} className="gd-q"><h3>{q}</h3><p>{a}</p></div>)}
        </Sec>
        <Sec id="yours" title="What is your rashi?">
          <p><Link href="/?start=1">Make your kundli</Link>: your Chandra rashi, nakshatra and lagna, free.</p>
          <p className="gd-nav"><Link href={`/rashi/${prev.slug}`}>← {prev.name}</Link> · <Link href="/rashi">All 12 rashis</Link> · <Link href={`/rashi/${next.slug}`}>{next.name} →</Link></p>
        </Sec>
      </Prose>
      {/* after the page, so the first child of #main is the page itself (header offset) */}
      <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) }} />
    </>
  );
}
