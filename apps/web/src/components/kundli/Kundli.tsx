/**
 * "Your kundli" (owner only): North Indian chart (whole-sign houses from the lagna, or a Chandra chart when the birth
 * time is unknown), the graha table, yogas present, Mangal Dosh and the Vimshottari timeline. Server-safe SVG/HTML.
 */
import type { KundliData } from "@/lib/cosmic";
import { GRAHA_DEVA, RASHI_DEVA } from "@/lib/copy/id-lines";

const HI: Record<string, string> = { Sun: "Surya", Moon: "Chandra", Mars: "Mangal", Mercury: "Budh", Jupiter: "Guru", Venus: "Shukra", Saturn: "Shani", Rahu: "Rahu", Ketu: "Ketu" };
const SHORT: Record<string, string> = { Sun: "सू", Moon: "चं", Mars: "मं", Mercury: "बु", Jupiter: "गु", Venus: "शु", Saturn: "श", Rahu: "रा", Ketu: "के" };
const DIGNITY: Record<string, string> = {
  exalted: "Uchcha (exalted)", debilitated: "Neecha (debilitated)", own: "Swakshetra (own sign)", moolatrikona: "Moolatrikona",
  "great friend": "Adhi-mitra", friend: "Mitra", neutral: "Sama", enemy: "Shatru", "great enemy": "Adhi-shatru",
};
const RASHI = ["Mesha", "Vrishabha", "Mithuna", "Karka", "Simha", "Kanya", "Tula", "Vrishchika", "Dhanu", "Makara", "Kumbha", "Meena"];
// North Indian layout on a 400×400 square: anchor of each house's label block, house 1 top centre, counter-clockwise
const ANCHOR: [number, number][] = [[200, 108], [100, 46], [46, 100], [108, 200], [46, 300], [100, 354], [200, 292], [300, 354], [354, 300], [292, 200], [354, 100], [300, 46]];
const NUM: [number, number][] = [[200, 176], [100, 86], [86, 100], [176, 200], [86, 300], [100, 314], [200, 224], [300, 314], [314, 300], [224, 200], [314, 100], [300, 86]];
const deg = (d: number) => `${Math.floor(d)}°${String(Math.floor((d % 1) * 60)).padStart(2, "0")}′`;
const fmtD = (iso: string) => new Date(iso + "T00:00:00Z").toLocaleDateString("en-IN", { month: "short", year: "numeric", timeZone: "UTC" });

export function KundliChart({ k }: { k: KundliData }) {
  const first = k.lagnaSign ?? k.moonSign;
  const byHouse: KundliData["planets"][] = Array.from({ length: 12 }, () => []);
  for (const p of k.planets) byHouse[(((p.signIndex - first) % 12) + 12) % 12].push(p);
  return (
    <figure className="kd-chart">
      <svg viewBox="-6 -6 412 412" role="img" aria-label={`${k.lagnaSign != null ? "Lagna chart" : "Chandra chart"}: ${byHouse.map((ps, h) => (ps.length ? `house ${h + 1}: ${ps.map((p) => HI[p.planet]).join(", ")}` : "")).filter(Boolean).join("; ")}`}>
        <rect x="0" y="0" width="400" height="400" rx="10" className="kd-l" />
        <path d="M0 0L400 400M400 0L0 400M200 0L400 200L200 400L0 200Z" className="kd-l" />
        {NUM.map(([x, y], h) => <text key={h} x={x} y={y} className="kd-n" textAnchor="middle" dominantBaseline="central">{((first + h) % 12) + 1}</text>)}
        {byHouse.map((ps, h) => ps.map((p, i) => {
          const [x, y] = ANCHOR[h];
          const cols = ps.length > 2 ? 2 : ps.length;
          const dx = cols === 1 ? 0 : i % 2 === 0 ? -17 : 17;
          const dy = (Math.floor(i / 2) - (Math.ceil(ps.length / 2) - 1) / 2) * 24;
          return (
            <text key={p.planet} x={x + dx} y={y + dy} textAnchor="middle" dominantBaseline="central" className={`kd-p${p.planet === "Moon" ? " kd-moon" : ""}`}>
              {SHORT[p.planet]}{p.retrograde && p.planet !== "Rahu" && p.planet !== "Ketu" ? "ᴿ" : ""}
            </text>
          );
        }))}
        {k.lagnaSign != null && <text x="200" y="146" textAnchor="middle" className="kd-asc">लग्न</text>}
      </svg>
      <figcaption className="f-cap">{k.lagnaSign != null ? `Lagna chart · ascendant ${RASHI[k.lagnaSign]} · numbers are rashis (1 = Mesha)` : "Chandra chart (no birth time): your Chandra rashi as house 1"}</figcaption>
    </figure>
  );
}

export function KundliSection({ k }: { k: KundliData }) {
  const now = new Date().toISOString().slice(0, 10);
  const span = k.mahadashas.length ? [k.mahadashas[0].start, k.mahadashas[k.mahadashas.length - 1].end] : null;
  const pos = (iso: string) => (span ? ((Date.parse(iso) - Date.parse(span[0])) / (Date.parse(span[1]) - Date.parse(span[0]))) * 100 : 0);
  return (
    <section className="kd" aria-labelledby="kd-t">
      <div>
        <p className="f-cap">Only you can see this part</p>
        <h2 id="kd-t" className="f-title f-title--l">Your kundli</h2>
      </div>
      <KundliChart k={k} />

      <div className="kd-block">
        <h3 className="f-title f-title--s">Where every graha was</h3>
        <div className="kd-table" role="table" aria-label="Planet positions">
          <div role="row" className="kd-tr kd-th"><span role="columnheader">Graha</span><span role="columnheader">Rashi</span><span role="columnheader">Nakshatra</span><span role="columnheader">House</span></div>
          {k.planets.map((p) => (
            <div role="row" key={p.planet} className="kd-tr">
              <span role="cell"><b>{HI[p.planet]}</b> <span lang="hi" className="kd-deva">{GRAHA_DEVA[p.planet]}</span>
                {(p.retrograde && p.planet !== "Rahu" && p.planet !== "Ketu") || p.combust ? <em className="kd-flag">{[p.retrograde && p.planet !== "Rahu" && p.planet !== "Ketu" ? "vakri" : "", p.combust ? "asta" : ""].filter(Boolean).join(" · ")}</em> : null}
                {p.dignity && DIGNITY[p.dignity] && p.dignity !== "neutral" ? <em className="kd-dig">{DIGNITY[p.dignity]}</em> : null}
              </span>
              <span role="cell">{p.rashi} <span lang="hi" className="kd-deva">{RASHI_DEVA[p.signIndex]}</span><br /><span className="f-data">{deg(p.degree)}</span></span>
              <span role="cell">{p.nakshatra}<br /><span className="f-data">pada {p.pada}</span></span>
              <span role="cell">{p.house ?? "–"}</span>
            </div>
          ))}
        </div>
        {!k.timeKnown && <p className="f-cap">No birth time, so houses are counted from your Chandra and Chandra&apos;s degree is approximate.</p>}
      </div>

      <div className="kd-block">
        <h3 className="f-title f-title--s">Yogas in your chart</h3>
        {k.yogas.length ? k.yogas.map((y, i) => (
          <div key={`${y.name}:${i}`} className="kd-yoga">
            <p><b>{y.name} yoga</b>{y.strength ? <span className="f-cap"> · {y.strength}</span> : null}</p>
            <p className="f-cap">{y.rule}{y.evidence.length ? ` · ${y.evidence.join(", ")}` : ""}</p>
          </div>
        )) : <p className="f-cap">None of the classical yogas we check (Gajakesari, Budhaditya, Pancha Mahapurusha, Adhi, Chandra-Mangal, Kemadruma) is formed.</p>}
      </div>

      {k.manglik && (
        <div className="kd-block">
          <h3 className="f-title f-title--s">Mangal Dosh</h3>
          <p>{k.manglik.effective ? "Present, and not cancelled." : k.manglik.flag ? "Formed, but cancelled." : k.manglik.cancellations.length ? "Formed only from Shukra, and cancelled." : "Not present."}</p>
          {k.manglik.cancellations.length > 0 && <p className="f-cap">Cancelled because: {k.manglik.cancellations.join("; ")}</p>}
        </div>
      )}

      {span && (
        <div className="kd-block">
          <h3 className="f-title f-title--s">Your dasha timeline</h3>
          {k.current && <p>Now: <b>{HI[k.current.maha]} Mahadasha</b> · {HI[k.current.antar]} Antardasha till {fmtD(k.current.end)}</p>}
          <div className="kd-dasha" role="list">
            {k.mahadashas.map((m) => {
              const on = m.start <= now && now < m.end;
              return (
                <div key={m.start} role="listitem" className={`kd-d${on ? " is-on" : ""}`} style={{ left: `${pos(m.start)}%`, width: `${pos(m.end) - pos(m.start)}%` }} title={`${HI[m.lord]}: ${fmtD(m.start)} – ${fmtD(m.end)}`}>
                  {pos(m.end) - pos(m.start) > 9 || on ? <span>{HI[m.lord]}</span> : null}
                </div>
              );
            })}
            <div className="kd-now" style={{ left: `${pos(now)}%` }} aria-hidden="true" />
          </div>
          <p className="f-cap">Vimshottari dasha: 120 years, 9 periods, starting from your Chandra&apos;s nakshatra.</p>
        </div>
      )}
    </section>
  );
}
