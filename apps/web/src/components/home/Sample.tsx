/**
 * Landing: a real sample, computed by the engine for made-up births (lib/site/sample.ts), so a first-time visitor sees
 * the actual output: a Rashi Patra with its kundli, one 2027 life area, and a Guna Marksheet. Server component.
 * The sample pair is not a user's check: their own score stays sealed until they open it (CLAUDE.md rule 2).
 */
import Link from "next/link";
import { BtnLink, Caption, Title } from "@/components/film";
import { KundliChart } from "@/components/kundli/Kundli";
import { AreaOpen } from "@/components/year/YearAreas";
import { getSample, SAMPLE_A, SAMPLE_B } from "@/lib/site/sample";
import { OpenFormButton } from "./OpenFormButton";
import { SampleTabs } from "./SampleTabs";

const num = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

export async function Sample() {
  const s = await getSample();
  if (!s) return null;
  const { id, year, match } = s;
  const mangalAny = match.mangal.people.some((p) => p.flag);
  return (
    <section id="sample" className="hb-sec hb-wrap" aria-labelledby="smp-t">
      <header className="hb-head">
        <p className="hb-deva" lang="hi">नमूना</p>
        <Title size="m" as="h2"><span id="smp-t">See a real reading before you type anything</span></Title>
        <p className="hb-sub">Computed by our engine for a made-up birth, not a real person: <b>{SAMPLE_A.label}</b>. Your own reading is worked out the same way from your details.</p>
      </header>
      <SampleTabs labels={["Rashi Patra", "Your year ahead", "Kundli milan"]}>
        <div className="smp-id">
          <KundliChart k={id.kundli} />
          <div className="smp-idcard">
            <Caption>Born under</Caption>
            <p className="smp-nak"><span className="f-deva" lang="hi">{id.nakDeva}</span> {id.nakshatra}<span className="smp-pada">pada {id.pada}</span></p>
            <p className="smp-title">{id.title}</p>
            <dl className="smp-facts">
              <div><dt>Chandra rashi</dt><dd>{id.rashi} <span lang="hi">{id.rashiDeva}</span></dd></div>
              {id.lagna && <div><dt>Lagna</dt><dd>{id.lagna}</dd></div>}
              {id.yoni && <div><dt>Yoni (animal)</dt><dd>{id.yoni.en} <span lang="hi">{id.yoni.hi}</span></dd></div>}
              {id.gana && <div><dt>Gana (temperament)</dt><dd>{id.gana.name}: {id.gana.gloss}</dd></div>}
              {id.era && <div><dt>Running dasha</dt><dd>{id.era.name} until {id.era.end}</dd></div>}
            </dl>
            <p className="smp-note">Yours also gets a short personal reading, the yogas in your chart, a Mangal Dosh check and your whole dasha timeline. Free.</p>
            <OpenFormButton />
          </div>
        </div>
        <div className="smp-year">
          <div>
            <Caption tone="bright">The nine life areas in the year ahead</Caption>
            <ul className="ya-grid smp-grid" aria-label="Strength of each life area in the year ahead for the sample">
              {year.grid.map((a) => <li key={a.key} data-s={a.strength}><span>{a.title}</span><b>{a.word}</b></li>)}
            </ul>
            <p className="smp-note">From Gochar (where Shani, Guru, Rahu and the rest move in the year ahead, counted from the birth Chandra), weighted by Ashtakavarga, inside the running Vimshottari dasha.</p>
          </div>
          {year.card && <AreaOpen a={year.card} />}
          <BtnLink href="/forecast" glyph="→">See my year ahead</BtnLink>
        </div>
        <div className="smp-match">
          <div className="smp-total">
            <Caption>Sample A × Sample B ({SAMPLE_B.label})</Caption>
            <p className="smp-score"><b>{num(match.total)}</b> out of 36</p>
            <p className="smp-result">{match.result}</p>
          </div>
          <ol className="smp-marks">
            {match.subjects.map((k) => (
              <li key={k.id} data-band={k.band}>
                <div className="smp-mk"><span className="smp-sk">{k.sanskrit}</span><span className="smp-sub">{k.subject}</span><b>{num(k.score)}/{k.max}</b></div>
                <p>{k.remark}</p>
              </li>
            ))}
          </ol>
          <p className="smp-note">
            {match.doshas.map((d) => `${d.id === "nadi" ? "Nadi" : "Bhakoot"} dosha: ${d.present ? (d.cancelled ? "present but cancelled" : "present") : "not present"}.`).join(" ")}
            {" "}Mangal Dosh: {mangalAny ? match.mangal.people.filter((p) => p.flag).map((p) => `${p.label} ${p.effective ? "has it" : "has it, cancelled"}`).join(", ") : "neither"}.
            {" "}The full match also covers fights, red flags, survival tips and both people&apos;s next 12 months.
          </p>
          <p className="smp-seal">Your own score stays sealed until you open your full match. <Link href="/check">Start a match</Link></p>
        </div>
      </SampleTabs>
    </section>
  );
}

/** Same footprint while the sample computes (first request only; then it's cached). */
export function SampleSkeleton() {
  return <div className="hb-sec hb-wrap smp-wait" aria-hidden="true"><div /><div /></div>;
}
