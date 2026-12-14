import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { Skeleton, SkeletonText } from "@/components/ds";
import { ExtrasPaywall } from "@/components/extras/ExtrasPaywall";
import { CopyLink, Viewed } from "@/components/extras/Share";
import { Disclaimer, Eyebrow, Findings, LockedRows, Meter, Page, Panel, Split, Strip } from "@/components/extras/ui";
import { RASHI, RASHI_SHORT } from "@/components/instrument";
import type { KaleshResult, PlanetRef } from "@/lib/features/astro";
import { decodeFree, decodeReport, getDecode } from "@/lib/features/decode";
import { CHIPS } from "@/lib/features/decodeCopy";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata(): Promise<Metadata> {
  return { title: "Kalesh decoded | AstroApocalypse", robots: { index: false } };
}

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", year: "numeric" }).toUpperCase();
const GRAHAS = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"];

/** TAB. 01: both charts and the sky at decode time, sign by sign. The cause clash is marked. */
function TransitTab({ k, a, b }: { k: KaleshResult; a: string; b: string }) {
  const hit = (who: PlanetRef["who"], planet: string) => !!k.cause && [k.cause.p1, k.cause.p2].some((p) => p.who === who && p.planet === planet);
  const cell = (who: PlanetRef["who"], planet: string, signIndex: number | undefined, rx?: boolean) => {
    if (signIndex == null) return <td className="x-muted">—</td>;
    const on = hit(who, planet);
    return (
      <td>
        <span style={on ? { background: "var(--ink)", color: "var(--paper)", padding: "3px 6px", marginLeft: -6 } : undefined}>
          <span className="desk:hidden">{RASHI_SHORT[signIndex]}</span><span className="max-desk:hidden">{RASHI[signIndex]}</span>{rx ? <span className={on ? "" : "x-muted"}> R</span> : null}{on && <span aria-label="clash"> ◆</span>}
        </span>
      </td>
    );
  };
  const from = (c: KaleshResult["a"], planet: string) => c.planets.find((p) => p.planet === planet);
  return (
    <table className="x-table">
      <caption>TAB. 01 — {a} × {b} × the sky · sidereal (Lahiri)</caption>
      <thead><tr><th>Graha</th><th>{a.slice(0, 10)}</th><th>{b.slice(0, 10)}</th><th>Sky</th></tr></thead>
      <tbody>
        {GRAHAS.map((g) => {
          const rahu = k.transits.Rahu;
          const t = k.transits[g] ?? (g === "Ketu" && rahu ? { ...rahu, sign_index: (rahu.sign_index + 6) % 12 } : undefined);
          return (
            <tr key={g}>
              <th scope="row">{g}</th>
              {cell("a", g, from(k.a, g)?.sign_index)}
              {cell("b", g, from(k.b, g)?.sign_index)}
              {cell("t", g, t?.sign_index, t?.retrograde && !["Rahu", "Ketu"].includes(g))}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

async function DecodeView({ params }: Props) {
  const { id } = await params;
  const d = await getDecode(id);
  if (!d) notFound();
  const { cause } = decodeFree(d);
  const chips = d.chips.map((c) => CHIPS.find((y) => y.id === c)?.label).filter(Boolean).join(" · ");

  const head = (
    <header className="space-y-8">
      <div>
        <Eyebrow className="x-in">Kalesh cause · {d.a_nick} × {d.b_nick}</Eyebrow>
        <h1 className="x-h1 x-h1--m x-in mt-3" style={{ "--d": "180ms" } as React.CSSProperties}>{cause.headline}</h1>
        <p className="x-lede x-in mt-4" style={{ "--d": "260ms" } as React.CSSProperties}>{cause.body}</p>
        {cause.bonus && <p className="x-notice mt-3">{cause.bonus}</p>}
        <p className="x-label mt-6">Reported: <span className="x-2">{chips}</span></p>
      </div>
      <TransitTab k={d.result} a={d.a_nick} b={d.b_nick} />
      <p className="x-notice">◆ = the planet pair behind the kalesh. R = retrograde. Signs are sidereal (Lahiri), sky at the time of the decode.</p>
    </header>
  );

  const share = (
    <Panel label="Send the decoder" id="LINK">
      <p className="x-body x-2">They get their own free decode. Your details stay yours.</p>
      <CopyLink id={d.id} link="/decode" label="Share the decoder" text="This app explained our fight using actual planets" event="decode_link_copied" />
    </Panel>
  );

  return (
    <Page>
      <Viewed name="decode_viewed" id={d.id} props={{ paid: d.paid }} />
      <Strip n="KD" name={`Decode № ${d.id} · ${d.paid ? "full decode" : "cause only"}`} right={fmtDate(d.created_at)} className="mb-8 desk:mb-12" />
      {d.paid ? (
        <Split
          main={<>{head}<Suspense fallback={<SkeletonText lines={8} />}><PaidDecode id={d.id} /></Suspense></>}
          aside={share}
        />
      ) : (
        <Split
          main={<>
            {head}
            <LockedRows label="The full decode · sealed" rows={["Kalesh level /10", "What they need", "What to say", "What NOT to say", "Peace offering", "Other clashes"]} />
          </>}
          aside={<>
            <ExtrasPaywall product="kalesh_decode" tier="single" targetId={d.id} payLabel="Unlock the decode"
              description={`Kalesh Decoder: ${d.a_nick} × ${d.b_nick}`}
              title="Unlock the full decode"
              lede={`You know the cause. The script for talking to ${d.b_nick} is already written.`}
              perks={[
                { icon: "score", text: "Kalesh level out of 10" },
                { icon: "lifebuoy", text: `What ${d.b_nick} actually needs` },
                { icon: "story", text: "What to say, and what not to" },
                { icon: "star", text: "A peace offering for their chart" },
              ]} />
            {share}
          </>}
        />
      )}
      <Disclaimer />
    </Page>
  );
}

async function PaidDecode({ id }: { id: string }) {
  const d = (await getDecode(id))!;
  const rep = await decodeReport(d);
  return (
    <section className="space-y-8">
      <Strip n="02" name="Full decode" right="Unsealed" />
      <div className="grid grid-cols-[auto_1fr] items-end gap-6">
        <p className="x-fig-num">{rep.level}<small>/10</small></p>
        <div className="pb-2">
          <p className="x-label">Kalesh level</p>
          <p className="x-h3 mt-1">{rep.levelLabel}</p>
        </div>
      </div>
      <Meter value={rep.level} hotFrom={7} label={`Kalesh level ${rep.level} of 10`} />
      <Findings items={[
        { k: "What they actually need", t: <>{rep.need}<span className="x-micro mt-2 block">{rep.needWhy}</span></> },
        { k: "What to say", t: <List items={rep.say} mark="+" /> },
        { k: "What NOT to say", t: <List items={rep.avoid} mark="×" /> },
        { k: "Peace offering", t: rep.peace },
        ...(rep.others.length ? [{ k: "Also clashing", t: rep.others.join(" · ") }] : []),
      ]} />
    </section>
  );
}

function List({ items, mark }: { items: ReactNode[]; mark: string }) {
  return <span className="block space-y-1">{items.map((s, i) => <span key={i} className="flex gap-3"><span className="x-mono x-muted" aria-hidden="true">{mark}</span><span>{s}</span></span>)}</span>;
}

function Loading() {
  return (
    <Page>
      <Strip n="KD" name="Kalesh Decoder" right="Computing" className="mb-8 desk:mb-12" />
      <Split main={<SkeletonText lines={10} />} aside={<Skeleton height={420} radius={0} />} />
    </Page>
  );
}

export default function DecodeResultPage(props: Props) {
  return <Suspense fallback={<Loading />}><DecodeView {...props} /></Suspense>;
}
