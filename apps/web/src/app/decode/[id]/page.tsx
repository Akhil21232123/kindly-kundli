import Logo from "@/components/Logo";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Paywall from "@/components/Paywall";
import Disclaimer from "@/components/features/Disclaimer";
import { CopyLink } from "@/components/features/FeatureShare";
import Viewed from "@/components/features/Viewed";
import { decodeFree, decodeReport, getDecode } from "@/lib/features/decode";
import { CHIPS } from "@/lib/features/decodeCopy";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata(): Promise<Metadata> {
  return { title: "Kalesh decoded | AstroApocalypse", robots: { index: false } };
}

async function DecodeView({ params }: Props) {
  const { id } = await params;
  const d = await getDecode(id);
  if (!d) notFound();
  const { cause } = decodeFree(d);

  return (
    <main className="mx-auto w-full max-w-md space-y-5 px-5 pb-28 pt-6">
      <Logo />
      <Viewed name="decode_viewed" id={d.id} props={{ paid: d.paid }} />
      <div className="text-xs uppercase tracking-widest text-haldi">Kalesh Decoder · {d.a_nick} × {d.b_nick}</div>
      <div className="flex flex-wrap gap-2 text-xs">
        {d.chips.map((c) => { const x = CHIPS.find((y) => y.id === c); return x && <span key={c} className="rounded-full bg-white/10 px-3 py-1">{x.emoji} {x.label}</span>; })}
      </div>

      <div className="card space-y-2 p-5">
        <div className="text-xs uppercase tracking-widest text-haldi">Kalesh cause</div>
        <div className="font-display text-2xl font-extrabold">{cause.headline}</div>
        <p className="text-sm leading-relaxed text-cream/85">{cause.body}</p>
        {cause.bonus && <p className="text-xs text-cream/65">{cause.bonus}</p>}
      </div>

      {d.paid ? <PaidDecode id={d.id} /> : (
        <>
          <div className="card relative overflow-hidden p-5">
            <div className="font-display text-lg font-extrabold">The full decode</div>
            <ul className="mt-3 grid grid-cols-2 gap-2 text-sm">
              {["Kalesh level /10", "What they need", "What to say", "What NOT to say", "Peace offering", "Other clashes"].map((l) => (
                <li key={l} className="rounded-xl bg-white/5 px-3 py-2">🔒 {l}</li>
              ))}
            </ul>
            <p className="blur-lock mt-4 text-sm">Kalesh level 7/10. Say: &ldquo;I don&apos;t want to win this.&rdquo; Don&apos;t say: &ldquo;calm down&rdquo;.</p>
          </div>
          <Paywall product="kalesh_decode" targetId={d.id} pricePaise={2900} cta="Unlock full decode" stickyNote="Level, script + peace offering" />
        </>
      )}
      <Disclaimer />
    </main>
  );
}

async function PaidDecode({ id }: { id: string }) {
  const d = (await getDecode(id))!;
  const rep = await decodeReport(d);
  return (
    <>
      <div className="card p-5">
        <div className="flex items-end justify-between">
          <div className="text-xs uppercase tracking-widest text-haldi">Kalesh level</div>
          <div className="font-display text-4xl font-extrabold text-haldi">{rep.level}<span className="text-lg text-cream/70">/10</span></div>
        </div>
        <div className="mt-3 flex gap-1" aria-label={`Kalesh level ${rep.level} of 10`}>
          {Array.from({ length: 10 }, (_, i) => (
            <div key={i} className={`h-3 flex-1 rounded-full ${i < rep.level ? "bg-gradient-to-r from-haldi to-coral" : "bg-white/10"}`} />
          ))}
        </div>
        <div className="mt-2 text-sm font-semibold">{rep.levelLabel}</div>
      </div>
      <Block title="What they actually need">{rep.need}<span className="mt-2 block text-xs text-cream/60">{rep.needWhy}</span></Block>
      <Block title="What to say 💬">{rep.say.map((s, i) => <span key={i} className="mt-1 block">{s}</span>)}</Block>
      <Block title="What NOT to say 🚫">{rep.avoid.map((s, i) => <span key={i} className="mt-1 block">• {s}</span>)}</Block>
      <Block title="Peace offering 🕊️">{rep.peace}</Block>
      {rep.others.length > 0 && <Block title="Also clashing">{rep.others.join(" · ")}</Block>}
      <CopyLink id={id} link="/decode" label="Send the decoder to a friend" text="This app explained our fight using actual planets 💀" event="decode_link_copied" />
    </>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="card p-5">
      <div className="font-display text-lg font-extrabold">{title}</div>
      <p className="mt-2 text-sm leading-relaxed text-cream/85">{children}</p>
    </div>
  );
}

export default function Page(props: Props) {
  return (
    <Suspense fallback={<main className="mx-auto max-w-md p-8 text-center text-cream/70">Reading today&apos;s sky…</main>}>
      <DecodeView {...props} />
    </Suspense>
  );
}
