import Logo from "@/components/Logo";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Paywall from "@/components/Paywall";
import ReportViewed from "@/components/ReportViewed";
import ShareBar from "@/components/ShareBar";
import { MODE_LABEL } from "@/lib/copy";
import { fullReport, getScan, hookView } from "@/lib/scan";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return {
    title: "Our kundli result | AstroApocalypse",
    openGraph: { images: [{ url: `/api/card/${id}?fmt=square`, width: 1080, height: 1080 }] },
    robots: { index: false },
  };
}

function PersonCard({ p }: { p: ReturnType<typeof hookView>["a"] }) {
  return (
    <div className="card space-y-2 p-4">
      <div className="font-display text-xl font-extrabold">{p.nick}</div>
      <div className="flex flex-wrap gap-2 text-xs">
        <span className="rounded-full bg-white/10 px-3 py-1">☀️ {p.sun}</span>
        <span className="rounded-full bg-white/10 px-3 py-1">🌙 {p.rashi}</span>
        <span className="rounded-full bg-white/10 px-3 py-1">✨ {p.nakshatra}</span>
        {p.lagna && <span className="rounded-full bg-white/10 px-3 py-1">⬆️ {p.lagna} lagna</span>}
      </div>
      <p className="text-sm">&ldquo;{p.roast}&rdquo;</p>
      <p className="text-xs text-cream/60">{p.moonRoast}</p>
    </div>
  );
}

const LOCKED = ["8 kootas explained", "Love", "Communication", "Money", "Fights", "Red flags", "Survival tips", "Final verdict"];

async function ScanView({ params }: Props) {
  const { id } = await params;
  const scan = await getScan(id);
  if (!scan) notFound();
  const h = hookView(scan);
  const gm = scan.result.guna_milan;

  return (
    <main className="mx-auto w-full max-w-md space-y-5 px-5 pb-28 pt-6">
      <Logo />
      <div className="text-xs uppercase tracking-widest text-haldi">{MODE_LABEL[scan.mode]} check</div>

      <div className="grid gap-3">
        <PersonCard p={h.a} />
        <PersonCard p={h.b} />
      </div>

      {/* SCORE */}
      <div className="card p-6 text-center">
        <div className="text-sm text-cream/70">Compatibility score</div>
        {scan.paid ? (
          <>
            <div className="font-display text-8xl font-extrabold text-haldi">{gm.score_100}<span className="text-2xl text-cream/70">/100</span></div>
            <div className="text-sm text-cream/70">Guna Milan: <b>{gm.total}/36</b></div>
          </>
        ) : (
          <div className="font-display text-8xl font-extrabold text-haldi">
            {h.scoreFirstDigit}<span className="blur-lock">{"8".repeat(h.scoreDigits - 1)}</span><span className="text-2xl text-cream/70">/100</span>
          </div>
        )}
      </div>

      {!scan.paid ? (
        <>
          <div className="card space-y-3 p-5">
            <div className="font-display text-lg font-extrabold">What the stars noticed 👀</div>
            {h.teaser.map((t, i) => <p key={i} className="text-sm leading-relaxed">• {t}</p>)}
          </div>

          <div className="card relative overflow-hidden p-5">
            <div className="font-display text-lg font-extrabold">Your full kalesh report</div>
            <ul className="mt-3 grid grid-cols-2 gap-2 text-sm">
              {LOCKED.map((l) => <li key={l} className="rounded-xl bg-white/5 px-3 py-2">🔒 {l}</li>)}
            </ul>
            <p className="blur-lock mt-4 text-sm">Mars clash, level 8/10. Rule: no serious talks after 11pm. One of you sends paragraphs, the other replies lol.</p>
          </div>

          <Paywall scanId={scan.id} a={scan.a_nick} b={scan.b_nick} />
          {h.anyTimeMissing && <p className="text-center text-xs text-cream/55">Birth time missing for one of you, so lagna insights are skipped. The score still works.</p>}
        </>
      ) : (
        <PaidReport id={scan.id} />
      )}

      <p className="pt-4 text-center text-xs text-cream/45">For entertainment only. Not advice on health, money, relationships or marriage.</p>
    </main>
  );
}

async function PaidReport({ id }: { id: string }) {
  const scan = (await getScan(id))!;
  const rep = await fullReport(scan);
  return (
    <>
      <ReportViewed scanId={id} />
      <div className="card p-5 text-center">
        <div className="text-xs uppercase tracking-widest text-haldi">Verdict</div>
        <p className="mt-2 font-display text-2xl font-extrabold leading-tight">{rep.verdict}</p>
      </div>
      <ShareBar scanId={id} text={`We got ${scan.result.guna_milan.score_100}/100 on AstroApocalypse 💀`} />

      <div className="card space-y-4 p-5">
        <div className="font-display text-lg font-extrabold">The 8 kootas</div>
        {rep.kootas.map((k) => (
          <div key={k.name}>
            <div className="flex justify-between text-sm font-semibold"><span>{k.title}</span><span className="text-haldi">{k.score}/{k.max}</span></div>
            <div className="mt-1 h-2 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-gradient-to-r from-haldi to-coral" style={{ width: `${(k.score / k.max) * 100}%` }} />
            </div>
            <p className="mt-1 text-sm text-cream/75">{k.line}</p>
          </div>
        ))}
      </div>

      {rep.sections.map((s) => (
        <div key={s.title} className="card p-5">
          <div className="font-display text-lg font-extrabold">{s.title}</div>
          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-cream/85">{s.body}</p>
        </div>
      ))}

      <a href="/#check" className="btn-primary">Check another person</a>
    </>
  );
}

export default function Page(props: Props) {
  return (
    <Suspense fallback={<main className="mx-auto max-w-md p-8 text-center text-cream/70">Reading the stars…</main>}>
      <ScanView {...props} />
    </Suspense>
  );
}
