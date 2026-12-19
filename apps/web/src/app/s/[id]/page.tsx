import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Go } from "@/components/ux/Go";
import { CosmicLoader } from "@/components/loader/CosmicLoader";
import { getCheck } from "@/lib/checks";
import { Suspense } from "react";
import Paywall from "@/components/Paywall";
import ReportViewed from "@/components/ReportViewed";
import ShareBar from "@/components/ShareBar";
import FeatureGrid from "@/components/ux/FeatureGrid";
import ScoreReveal from "@/components/ux/ScoreReveal";
import StarReveal, { type RevealStep } from "@/components/ux/StarReveal";
import StoryMode from "@/components/ux/StoryMode";
import type { Chart } from "@/lib/astro";
import { buildReport, MODE_LABEL } from "@/lib/copy";
import { fullReport, getScan, hookView, type ScanRow } from "@/lib/scan";
import { Seal } from "@/components/film";
import { tierPrice } from "@/lib/pricing";
import { indianDeep, indianText } from "@/lib/indian";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return {
    title: "Our kundli result",
    openGraph: { images: [{ url: `/api/card/${id}?fmt=square`, width: 1080, height: 1080 }] },
    robots: { index: false },
  };
}

type Person = ReturnType<typeof hookView>["a"];

function PersonCard({ p, tone }: { p: Person; tone: "lime" | "pink" }) {
  return (
    <div className="card space-y-2.5 p-4">
      <div className="flex items-center gap-3">
        <div aria-hidden className={`grid h-11 w-11 shrink-0 place-items-center rounded-full font-display text-lg font-extrabold text-ink ${tone === "lime" ? "bg-lime-400" : "bg-pink-500"}`}>
          {p.nick.slice(0, 1).toUpperCase()}
        </div>
        <div className="min-w-0">
          <div className="truncate font-display text-xl font-extrabold leading-tight">{p.nick}</div>
          <div className="text-xs text-muted">{p.rashi} Chandra · {p.nakshatra}</div>
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5">
        <span className="chip">☾ {p.nakshatra}</span>
        <span className="chip">🌙 {p.rashi}</span>
        {p.lagna && <span className="chip">⬆️ {p.lagna} lagna</span>}
      </div>
      <p className="text-[15px] font-semibold leading-snug">&ldquo;{p.roast}&rdquo;</p>
      <p className="text-xs leading-snug text-muted">{p.moonRoast}</p>
    </div>
  );
}

function Duo({ h }: { h: ReturnType<typeof hookView> }) {
  return (
    <div className="relative grid gap-3">
      <PersonCard p={h.a} tone="lime" />
      <div aria-hidden className="absolute left-1/2 top-1/2 z-10 grid h-10 w-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-bone/20 bg-ink font-display text-lg font-extrabold text-lime-400 shadow-elev-1">×</div>
      <PersonCard p={h.b} tone="pink" />
    </div>
  );
}

/** Real computed facts for the reveal animation. Never includes the score. */
function revealSteps(s: ScanRow): RevealStep[] {
  const sign = (c: Chart, p: string) => c.planets.find((x) => x.planet === p)?.sign ?? "?";
  const { a, b } = s.result;
  const steps: RevealStep[] = [
    { label: `Locating ${s.a_nick}'s Chandra`, value: `${a.moon.rashi} · ${a.moon.nakshatra}` },
    { label: `Locating ${s.b_nick}'s Chandra`, value: `${b.moon.rashi} · ${b.moon.nakshatra}` },
    { label: "Checking Shukra", value: `${sign(a, "Venus")} × ${sign(b, "Venus")}` },
    { label: "Checking Mangal", value: `${sign(a, "Mars")} × ${sign(b, "Mars")}` },
  ];
  if (a.lagna && b.lagna) steps.push({ label: "Lagnas", value: `${a.lagna.sign} × ${b.lagna.sign}` });
  steps.push({ label: "Matching 8 kootas", value: "36 points weighed" }, { label: "Score", value: "sealed 🔒" });
  return steps.map((x) => ({ ...x, value: indianText(x.value) })); // old v1 engine names signs the Western way
}

function Unpaid({ scan, h }: { scan: ScanRow; h: ReturnType<typeof hookView> }) {
  // Section names only (no content) so the preview matches exactly what this mode's report contains.
  const sectionTitles = buildReport(scan.result, scan.mode, scan.a_nick, scan.b_nick).sections.map((x) => x.title);
  const includes = ["Exact score + Guna Milan /36", "All 8 kootas, explained", ...sectionTitles, "Verdict card", "Story mode + HD share cards"];
  return (
    <>
      <StarReveal id={scan.id} steps={revealSteps(scan)} />
      <Duo h={h} />

      <div className="card glow-ring p-6 text-center">
        <div className="text-xs font-bold uppercase tracking-widest text-lime-400">Compatibility score</div>
        <div className="mt-3 flex justify-center"><Seal /></div>
        <p className="mt-2 text-sm text-secondary">The stars computed it. The exact number is in your report.</p>
      </div>

      <div className="card space-y-3 p-5">
        <div className="font-display text-lg font-extrabold">What the stars noticed 👀</div>
        {h.teaser.map((t, i) => (
          <p key={i} className="flex gap-3 text-[15px] leading-relaxed"><span aria-hidden className="text-lime-400">✦</span><span>{t}</span></p>
        ))}
      </div>

      <section id="unlock" aria-labelledby="unlock-h" className="card glow-ring relative overflow-hidden p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="unlock-h" className="font-display text-xl font-extrabold leading-tight">Your full kalesh report</h2>
            <p className="mt-1 text-sm text-secondary">Everything below, for {scan.a_nick} × {scan.b_nick}.</p>
          </div>
          <div className="shrink-0 rounded-2xl border-2 border-trust-500 bg-trust-900 px-3 py-1.5 text-center font-display text-trust-300">
            <div className="text-xl font-extrabold leading-none">{tierPrice("match")}</div>
            <div className="text-[10px] font-bold uppercase">one-time</div>
          </div>
        </div>
        <ul className="mt-4 grid grid-cols-2 gap-2 text-sm">
          {includes.map((l, i) => (
            <li key={l} className={`${i === includes.length - 1 && includes.length % 2 ? "col-span-2 " : ""}flex min-h-11 items-center gap-2 rounded-xl bg-bone/5 px-3 py-2 leading-tight`}><span aria-hidden>🔒</span>{l}</li>
          ))}
        </ul>
        <div aria-hidden className="relative mt-4 rounded-2xl bg-bone/5 p-4">
          <p className="blur-lock text-sm leading-relaxed">Your Budh placements decide who sends paragraphs and who replies with one word. Here is what that means for the next fight, and the rule that keeps it short.</p>
          <div className="absolute inset-0 grid place-items-center text-xs font-bold uppercase tracking-widest text-secondary">Preview locked</div>
        </div>
        <p className="mt-4 text-center text-xs text-muted">Instant on screen after UPI. Yours to keep and share.</p>
        <div className="mt-3">
          <Paywall product="compat_scan" targetId={scan.id} a={scan.a_nick} b={scan.b_nick} pricePaise={4900} cta="Unlock full report" stickyNote="Exact score + full kalesh report" />
        </div>
      </section>

      {h.anyTimeMissing && <p className="text-center text-xs text-muted">Birth time missing for one of you, so lagna insights are skipped. The score still works.</p>}

      <div className="pt-2 text-center text-sm text-muted">
        Not today? <a href="/daily" className="font-semibold t-link">Get the free Daily Kalesh</a> or{" "}
        <a href="/check" className="font-semibold t-link">check someone else</a>.
      </div>
    </>
  );
}

async function Paid({ scan, h }: { scan: ScanRow; h: ReturnType<typeof hookView> }) {
  // share page (anyone with the link): grahas/rashis only, and no degrees or exact dates
  const rep = indianDeep(await fullReport(scan), true, [scan.a_nick, scan.b_nick]);
  const gm = scan.result.guna_milan;
  const shareText = `We got ${gm.score_100}/100 on AstroApocalypse 💀`;
  return (
    <>
      <ReportViewed scanId={scan.id} />
      <ScoreReveal id={scan.id} score={gm.score_100} total={gm.total} band={gm.band} />

      <div className="card p-5 text-center">
        <div className="text-xs font-bold uppercase tracking-widest text-lime-400">Verdict</div>
        <p className="mt-2 font-display text-2xl font-extrabold leading-tight">&ldquo;{rep.verdict}&rdquo;</p>
      </div>

      <StoryMode data={{
        id: scan.id, a: scan.a_nick, b: scan.b_nick, modeLabel: MODE_LABEL[scan.mode], score: gm.score_100, total: gm.total,
        verdict: rep.verdict, shareText, kootas: rep.kootas.map(({ title, score, max }) => ({ title, score, max })), sections: rep.sections,
      }} />
      <div className="card space-y-3 p-4">
        <div className="text-sm font-bold">Share the damage 📸</div>
        <ShareBar scanId={scan.id} text={shareText} />
      </div>

      <Duo h={h} />

      <div className="card space-y-4 p-5">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-lg font-extrabold">The 8 kootas</h2>
          <span className="text-sm font-bold text-lime-400">{gm.total}/36</span>
        </div>
        {rep.kootas.map((k) => (
          <div key={k.name}>
            <div className="flex justify-between text-sm font-semibold"><span>{k.title}</span><span className="text-lime-400">{k.score}/{k.max}</span></div>
            <div className="mt-1 h-2 overflow-hidden rounded-full bg-bone/10" role="progressbar" aria-label={k.title} aria-valuemin={0} aria-valuemax={k.max} aria-valuenow={k.score}>
              <div className="h-full rounded-full bg-data-fill" style={{ width: `${(k.score / k.max) * 100}%` }} />
            </div>
            <p className="mt-1 text-sm text-secondary">{k.line}</p>
          </div>
        ))}
      </div>

      {rep.sections.map((s) => (
        <div key={s.title} className="card p-5">
          <h2 className="font-display text-lg font-extrabold">{s.title}</h2>
          <p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed text-secondary">{s.body}</p>
        </div>
      ))}

      <section className="space-y-3 pt-4">
        <h2 className="font-display text-2xl font-extrabold">What next?</h2>
        <a href="/check" className="btn-primary">Check another person</a>
        <FeatureGrid skip="/check" />
      </section>
    </>
  );
}

async function ScanView({ params }: Props) {
  const { id } = await params;
  // New-shape checks (engine v2, same scans table) live at /check/[id]; v1 scans keep this legacy page.
  const v2 = await getCheck(id).catch(() => null);
  if (v2 && v2.engine_version >= 2) return <main><Go to={`/check/${id}`} /></main>; // not redirect(): blank inside streamed Suspense
  const scan = await getScan(id);
  if (!scan) notFound();
  const h = indianDeep(hookView(scan), true, [scan.a_nick, scan.b_nick]);

  return (
    <main className="mx-auto w-full max-w-md space-y-5 px-4 pb-32 pt-5">
      <div className="text-center">
        <div className="text-xs font-bold uppercase tracking-widest text-lime-400">{MODE_LABEL[scan.mode]} check</div>
        <h1 className="mt-1 font-display text-3xl font-extrabold leading-tight">{scan.a_nick} <span className="text-lime-400">×</span> {scan.b_nick}</h1>
      </div>
      {scan.paid ? <Paid scan={scan} h={h} /> : <Unpaid scan={scan} h={h} />}
      <p className="pt-4 text-center text-xs text-faint">AstroApocalypse is AI and can make mistakes. Please double-check important things.</p>
    </main>
  );
}

export default function Page(props: Props) {
  return (
    <Suspense fallback={<main><CosmicLoader kind="page" overlay={false} /></main>}>
      <ScanView {...props} />
    </Suspense>
  );
}
