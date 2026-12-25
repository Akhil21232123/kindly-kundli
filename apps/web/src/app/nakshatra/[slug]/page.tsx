import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Prose, Sec } from "@/components/home/Prose";
import { JsonLd } from "@/components/seo/JsonLd";
import { NAKSHATRAS, slug as toSlug } from "@/lib/guide/data";
import { SITE_URL } from "@/lib/site/url";

/** One page per nakshatra (25 Dec): fixed classical facts, for people searching "Punarvasu nakshatra" and for AI answers. */
export function generateStaticParams() {
  return NAKSHATRAS.map((n) => ({ slug: n.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const n = NAKSHATRAS.find((x) => x.slug === slug);
  if (!n) return {};
  return {
    title: `${n.name} nakshatra: deity, ruling graha, gana, yoni and padas`,
    description: `${n.name} (${n.deva}) is nakshatra ${n.i + 1} of 27, from ${n.from} to ${n.to}. Deity ${n.deity}, symbol ${n.symbol}, ruled by ${n.lord}. ${n.gana} gana, ${n.yoni} yoni, ${n.nadi} nadi. Find out if it is your birth star.`,
    alternates: { canonical: `/nakshatra/${n.slug}` },
  };
}

export default async function NakshatraPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const n = NAKSHATRAS.find((x) => x.slug === slug);
  if (!n) notFound();
  const prev = NAKSHATRAS[(n.i + 26) % 27], next = NAKSHATRAS[(n.i + 1) % 27];
  const faq: [string, string][] = [
    [`What is ${n.name} nakshatra?`, `${n.name} is the ${ord(n.i + 1)} of the 27 nakshatras (lunar mansions) of Vedic astrology. It spans ${n.from} to ${n.to} of the sidereal zodiac. Its deity is ${n.deity} and its symbol is ${n.symbol}; its theme is ${n.theme}.`],
    [`Which graha rules ${n.name}?`, `${n.lord} rules ${n.name}. That is also why someone born with Chandra in ${n.name} starts life in the ${n.lord} Mahadasha of the Vimshottari dasha.`],
    [`Which rashi is ${n.name} in?`, n.rashis.length > 1 ? `${n.name} is split between ${n.rashis.join(" and ")}: padas in each are listed below.` : `${n.name} lies entirely in ${n.rashis[0]} rashi.`],
    [`What are the gana, yoni and nadi of ${n.name}?`, `${n.gana} gana (${n.ganaGloss}), ${n.yoni} yoni and ${n.nadi} nadi. These three are used in Guna Milan (Ashtakoota kundli matching).`],
    [`How do I know if ${n.name} is my nakshatra?`, `Your birth nakshatra (janma nakshatra) is where Chandra stood when you were born. It needs your birth date and city, and the time helps when Chandra was near the edge of a nakshatra. AstroApocalypse works it out for free.`],
  ];
  return (
    <>
      <Prose kicker={`Nakshatra ${n.i + 1} of 27 · ${n.deva}`} title={`${n.name} nakshatra`}
        lede={`${n.name} spans ${n.from} to ${n.to}. Deity ${n.deity}, symbol ${n.symbol}, ruled by ${n.lord}. Its theme is ${n.theme}.`}>
        <Sec id="facts" title="At a glance">
          <dl className="gd-facts">
            {([["Devanagari", n.deva], ["Ruling graha", n.lord], ["Deity", n.deity], ["Symbol", n.symbol], ["Theme", n.theme], ["Rashi", n.rashis.join(" and ")],
              ["Gana (temperament)", `${n.gana}: ${n.ganaGloss}`], ["Yoni (instinct animal)", n.yoni], ["Nadi", n.nadi], ["Our name for it", n.title]] as [string, string][]).map(([k, v]) => (
              <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
            ))}
          </dl>
        </Sec>
        <Sec id="padas" title="The four padas">
          <p>Each nakshatra has four quarters (padas) of 3°20′. The pada sets the navamsa (D9) rashi.</p>
          <ul className="gd-list">{n.padas.map((p) => <li key={p.n}><b>Pada {p.n}</b> · in {p.rashi} · navamsa {p.navamsa}</li>)}</ul>
        </Sec>
        <Sec id="matching" title={`${n.name} in kundli matching`}>
          <p>In Guna Milan, {n.name} brings <b>{n.gana} gana</b> to the Gana koota (6 points), <b>{n.yoni} yoni</b> to the Yoni koota (4 points) and <b>{n.nadi} nadi</b> to the Nadi koota (8 points). Two people with the same nadi get Nadi dosha. <Link href="/check">Match two kundlis</Link> to see all eight kootas.</p>
        </Sec>
        <Sec id="faq" title="Questions">
          {faq.map(([q, a]) => <div key={q} className="gd-q"><h3>{q}</h3><p>{a}</p></div>)}
        </Sec>
        <Sec id="yours" title="Is it your birth star?">
          <p><Link href="/?start=1">Make your kundli</Link> from your birth date, time and city: your nakshatra, rashi, yoni and gana, free.</p>
          <p className="gd-nav"><Link href={`/nakshatra/${prev.slug}`}>← {prev.name}</Link> · <Link href="/nakshatra">All 27 nakshatras</Link> · <Link href={`/nakshatra/${next.slug}`}>{next.name} →</Link></p>
          <p className="gd-nav">In {n.rashis.map((r, i) => <span key={r}>{i ? " and " : ""}<Link href={`/rashi/${toSlug(r)}`}>{r} rashi</Link></span>)}</p>
        </Sec>
      </Prose>
      {/* after the page, so the first child of #main is the page itself (header offset) */}
      <JsonLd data={{
        "@context": "https://schema.org", "@type": "FAQPage",
        mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
      }} />
      <JsonLd data={{
        "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
          { "@type": "ListItem", position: 1, name: "Nakshatras", item: `${SITE_URL}/nakshatra` },
          { "@type": "ListItem", position: 2, name: n.name, item: `${SITE_URL}/nakshatra/${n.slug}` },
        ],
      }} />
    </>
  );
}

function ord(n: number) { const s = ["th", "st", "nd", "rd"], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }
