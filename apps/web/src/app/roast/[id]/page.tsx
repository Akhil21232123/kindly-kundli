import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Skeleton, SkeletonText } from "@/components/ds";
import { ExtrasPaywall } from "@/components/extras/ExtrasPaywall";
import { CopyLink, ShareCardActions, Viewed } from "@/components/extras/Share";
import { Disclaimer, Eyebrow, Facts, Findings, LockedRows, Page, Panel, Split, Strip } from "@/components/extras/ui";
import { KundliChart, NAME_TO_ID, RASHI, type KundliPlanet } from "@/components/instrument";
import type { Chart } from "@/lib/astro";
import { fromNick, getRoast, roastFree, roastPack } from "@/lib/features/roast";
import type { Intensity } from "@/lib/features/roastCopy";

type Props = { params: Promise<{ id: string }> };

const HEAT: Record<Intensity, string> = { mild: "Mild", medium: "Medium", spicy: "Spicy" };

export async function generateMetadata(): Promise<Metadata> {
  return { title: "Rashi Roast | AstroApocalypse", robots: { index: false } };
}

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", year: "numeric" }).toUpperCase();

/** The roast subject's chart (computed by the engine), as a North-Indian diamond. Lagna when the time is known, else Moon as H1. */
function ChartFig({ c }: { c: Chart }) {
  const planets: KundliPlanet[] = c.planets.filter((p) => NAME_TO_ID[p.planet]).map((p) => ({ id: NAME_TO_ID[p.planet], signIndex: p.sign_index, retrograde: p.retrograde && !["Rahu", "Ketu"].includes(p.planet) }));
  const lagna = c.lagna?.sign_index ?? c.moon.sign_index;
  return (
    <figure className="x-fig">
      <KundliChart lagnaSign={lagna} planets={planets} basis={c.lagna ? "LAGNA" : "CHANDRA"} size={420} className="mx-auto desk:mx-0"
        title={c.lagna ? "FIG. 01 — RASHI CHART · WHOLE SIGN" : "FIG. 01 — CHANDRA CHART · MOON AS H1"} />
    </figure>
  );
}

async function RoastView({ params }: Props) {
  const { id } = await params;
  const r = await getRoast(id);
  if (!r) notFound();
  const f = roastFree(r);
  const from = await fromNick(r.from_id);

  const head = (
    <header className="space-y-8">
      <div>
        <Eyebrow className="x-in">Rashi Roast · <b>{HEAT[r.intensity]} heat</b> · {r.subject === "self" ? "self-roast" : "friend roast"}</Eyebrow>
        <h1 className="x-h1 x-in mt-3 break-words" style={{ "--d": "180ms" } as React.CSSProperties}>{f.nick}</h1>
      </div>
      <div className="grid grid-cols-1 gap-8 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:items-start">
        <ChartFig c={r.chart} />
        <Facts rows={[
          { k: "Sun", v: <>{f.sun} <span className="x-mono x-muted">· western</span></> },
          { k: "Moon", v: <>{f.rashi} <span className="x-mono x-muted">· sidereal</span></> },
          { k: "Nakshatra", v: <>{f.nakshatra} <span className="x-mono x-muted">· pada {r.chart.moon.pada}</span></> },
          { k: "Lagna", v: f.lagna ?? <span className="x-muted">Needs birth time</span> },
          { k: "Mars", v: (() => { const m = r.chart.planets.find((p) => p.planet === "Mars"); return m ? <>{RASHI[m.sign_index][0] + RASHI[m.sign_index].slice(1).toLowerCase()}{m.house ? <span className="x-mono x-muted"> · H{m.house}</span> : null}</> : "—"; })() },
        ]} />
      </div>
    </header>
  );

  const friend = (
    <Panel label={from ? `Roast ${from.nick} back` : "Roast a friend"} id="LINK">
      <p className="x-body x-2">Send a link. They enter their own details and get roasted by their own kundli.</p>
      <CopyLink id={r.id} link={`/roast?from=${r.id}`} label={from ? `Send ${from.nick} a roast-back link` : "Get the roast-a-friend link"}
        text="My kundli just roasted me. Your turn" event={from ? "roast_back_link" : "roast_friend_link"} />
    </Panel>
  );

  return (
    <Page>
      <Viewed name="roast_viewed" id={r.id} props={{ paid: r.paid }} />
      <Strip n="RR" name={`Roast № ${r.id} · ${r.paid ? "full pack" : "free line"}`} right={fmtDate(r.created_at)} className="mb-8 desk:mb-12" />
      {r.paid ? (
        <Split
          main={<>{head}<Suspense fallback={<SkeletonText lines={8} />}><PaidPack id={r.id} /></Suspense></>}
          aside={<>
            <Panel label="Post your roast" id="1080 PX">
              <ShareCardActions id={r.id} card={`/api/roast/${r.id}/card`} link={`/roast?from=${r.id}`} primary
                text="My kundli roasted me. Roast yours:" linkLabel="Copy roast challenge link" />
            </Panel>
            {friend}
          </>}
        />
      ) : (
        <Split
          main={<>
            {head}
            <section>
              <Strip n="02" name="Findings" right="1 of 5 open" />
              <div className="mt-6"><Findings quoteFirst items={[{ k: `${f.sun} sun · the free line`, t: <>&ldquo;{f.line}&rdquo;</> }]} /></div>
            </section>
            <LockedRows label="The rest of your pack · sealed" rows={["Archetype title", `Moon roast · ${f.rashi}`, `Nakshatra roast · ${f.nakshatra}`, f.lagna ? `Lagna roast · ${f.lagna}` : "Second Moon roast", "How you fight · Mars", "Story share card"]} />
            <div className="hidden desk:block">{friend}</div>
          </>}
          aside={<>
            <ExtrasPaywall product="roast_pack" tier="single" targetId={r.id} payLabel="Unlock my roast"
              description={`Rashi Roast pack: ${f.nick}`}
              title="Unlock the full roast pack"
              lede={`Your archetype title is already computed from your ${f.rashi} Moon. One tap and it's yours.`}
              perks={[
                { icon: "star", text: "Your archetype title" },
                { icon: "moon", text: "Moon, nakshatra and lagna roasts" },
                { icon: "flame", text: "How you fight, by Mars" },
                { icon: "story", text: "HD Story card to post" },
              ]} />
            <div className="desk:hidden">{friend}</div>
          </>}
        />
      )}
      <Disclaimer />
    </Page>
  );
}

async function PaidPack({ id }: { id: string }) {
  const r = (await getRoast(id))!;
  const pack = await roastPack(r);
  return (
    <section>
      <Strip n="02" name="Findings" right={`${pack.lines.length} of ${pack.lines.length} open`} />
      <div className="mt-6 border-t border-ink py-6">
        <p className="x-label">Archetype</p>
        <p className="x-h2 x-sig mt-2">{pack.title}</p>
      </div>
      <Findings items={pack.lines.map((l) => ({ k: plainLabel(l.label), t: l.text }))} />
    </section>
  );
}

/** Pack labels carry an emoji prefix in lib copy; never rendered (design v3 §1). */
const plainLabel = (s: string) => s.replace(/^[^\p{L}\p{N}]+/u, "");

function Loading() {
  return (
    <Page>
      <Strip n="RR" name="Rashi Roast" right="Computing" className="mb-8 desk:mb-12" />
      <Split main={<SkeletonText lines={10} />} aside={<Skeleton height={420} radius={0} />} />
    </Page>
  );
}

export default function RoastPage(props: Props) {
  return <Suspense fallback={<Loading />}><RoastView {...props} /></Suspense>;
}
