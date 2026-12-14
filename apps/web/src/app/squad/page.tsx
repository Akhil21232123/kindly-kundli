import type { Metadata } from "next";
import SquadForm from "@/components/extras/SquadForm";
import { Hl, Hero, LandingGrid, Page, Strip } from "@/components/extras/ui";
import { SQUAD_MAX } from "@/lib/features/squad";
import { TIERS, tierPrice } from "@/lib/pricing";

export const metadata: Metadata = { title: "Squad Report | AstroApocalypse", description: "Who's the Glue, who's the Drama Starter? Your friend group's kundli, decoded." };

const PAIRS = (SQUAD_MAX * (SQUAD_MAX - 1)) / 2;
const KOOTAS: [string, number][] = [["Varna", 1], ["Vashya", 2], ["Tara", 3], ["Yoni", 4], ["Graha Maitri", 5], ["Gana", 6], ["Bhakoot", 7], ["Nadi", 8]];

/** TAB. 01: the arithmetic of a squad report (real counts: members, pairs, kootas, points). */
function Computation() {
  return (
    <table className="x-table">
      <caption>TAB. 01 — What a squad of {SQUAD_MAX} gets checked on</caption>
      <thead><tr><th>Koota</th><th className="num">Max / pair</th><th className="num">Max / squad</th></tr></thead>
      <tbody>
        {KOOTAS.map(([k, m]) => (
          <tr key={k}><td>{k}</td><td className="num">{m}</td><td className="num">{m * PAIRS}</td></tr>
        ))}
        <tr><td><b>Ashtakoota total</b></td><td className="num"><b>36</b></td><td className="num"><b>{36 * PAIRS}</b></td></tr>
      </tbody>
      <tfoot><tr><td colSpan={3} className="x-micro pt-3">{PAIRS} pairs × {KOOTAS.length} kootas = {PAIRS * KOOTAS.length} checks per squad.</td></tr></tfoot>
    </table>
  );
}

const STEPS = [
  { t: "Create the squad", d: "Name it and add your own details." },
  { t: "Friends join by link", d: "Each adds only their own details." },
  { t: "One person unlocks", d: `${tierPrice("squad")} once. Everyone in the squad sees it.` },
];

export default function SquadPage() {
  return (
    <Page>
      <Strip n="SQ" name={`Squad report · ${SQUAD_MAX} people · ${PAIRS} pairs`} right="IST" className="mb-8 desk:mb-12" />
      <LandingGrid
        hero={
          <div className="space-y-10 desk:space-y-14">
            <Hero kicker={<>Squad report · <b>{tierPrice("squad")}</b> for {TIERS.squad.people.toLowerCase()}</>}
              title={<>Your squad&apos;s <Hl>kundli</Hl>, finally exposed.</>}
              lede="Three friends, every pair matched on the full 36-point Ashtakoota. Find the Glue, the Drama Starter and the Chaos Agent." />
            <Computation />
          </div>
        }
        form={<SquadForm mode="create" />}
        below={
          <section>
            <Strip n="02" name="How it works" right={`${STEPS.length} steps`} />
            <ol className="mt-4">
              {STEPS.map((s, i) => (
                <li key={s.t} className="grid grid-cols-[56px_1fr] border-b border-rule py-4">
                  <span className="x-find__id">S-{String(i + 1).padStart(2, "0")}</span>
                  <span><span className="block font-semibold">{s.t}</span><span className="x-micro">{s.d}</span></span>
                </li>
              ))}
            </ol>
          </section>
        }
      />
    </Page>
  );
}
