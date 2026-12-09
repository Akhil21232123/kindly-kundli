import Logo from "@/components/Logo";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Paywall from "@/components/Paywall";
import Disclaimer from "@/components/features/Disclaimer";
import FeatureShare, { CopyLink } from "@/components/features/FeatureShare";
import Viewed from "@/components/features/Viewed";
import { fromNick, getRoast, roastFree, roastPack } from "@/lib/features/roast";
import { INTENSITY_LABEL } from "@/lib/features/roastCopy";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata(): Promise<Metadata> {
  return { title: "Rashi Roast | AstroApocalypse", robots: { index: false } };
}

async function RoastView({ params }: Props) {
  const { id } = await params;
  const r = await getRoast(id);
  if (!r) notFound();
  const f = roastFree(r);
  const from = await fromNick(r.from_id);

  return (
    <main className="mx-auto w-full max-w-md space-y-5 px-5 pb-28 pt-6">
      <Logo />
      <Viewed name="roast_viewed" id={r.id} props={{ paid: r.paid }} />
      <div className="text-xs uppercase tracking-widest text-haldi">Rashi Roast · {INTENSITY_LABEL[r.intensity]}</div>

      <div className="card space-y-3 p-5">
        <div className="font-display text-2xl font-extrabold">{f.nick}</div>
        <div className="flex flex-wrap gap-2 text-xs">
          <span className="rounded-full bg-white/10 px-3 py-1">☀️ {f.sun}</span>
          <span className="rounded-full bg-white/10 px-3 py-1">🌙 {f.rashi}</span>
          <span className="rounded-full bg-white/10 px-3 py-1">✨ {f.nakshatra}</span>
          {f.lagna && <span className="rounded-full bg-white/10 px-3 py-1">⬆️ {f.lagna} lagna</span>}
        </div>
        <p className="font-display text-xl font-extrabold leading-snug">&ldquo;{f.line}&rdquo;</p>
      </div>

      {r.paid ? <PaidPack id={r.id} /> : (
        <>
          <div className="card relative overflow-hidden p-5">
            <div className="font-display text-lg font-extrabold">Full roast pack 🔥</div>
            <ul className="mt-3 grid grid-cols-2 gap-2 text-sm">
              {["Your archetype title", "Moon roast", "Nakshatra roast", "Lagna roast", "How you fight (Mars)", "Story share card"].map((l) => (
                <li key={l} className="rounded-xl bg-white/5 px-3 py-2">🔒 {l}</li>
              ))}
            </ul>
            <p className="blur-lock mt-4 text-sm">The Overthinking Group Chat Admin. Moon roast: processes feelings by talking to everyone except you.</p>
          </div>
          <Paywall product="roast_pack" targetId={r.id} pricePaise={2900} cta="Unlock roast pack" stickyNote="5 roast lines + card" />
        </>
      )}

      <div className="card space-y-3 p-5">
        <div className="font-display text-lg font-extrabold">{from ? `Roast ${from.nick} back 😈` : "Roast a friend 🎯"}</div>
        <p className="text-sm text-cream/75">Send a link. They enter their own details and get roasted by their own kundli.</p>
        <CopyLink id={r.id} link={`/roast?from=${r.id}`} label={from ? `Send ${from.nick} a roast-back link` : "Get roast-a-friend link"}
          text="My kundli just roasted me. Your turn 😈" event={from ? "roast_back_link" : "roast_friend_link"} primary />
      </div>
      <a href="/" className="block text-center text-sm underline">Check compatibility with someone →</a>
      <Disclaimer />
    </main>
  );
}

async function PaidPack({ id }: { id: string }) {
  const r = (await getRoast(id))!;
  const pack = await roastPack(r);
  return (
    <>
      <div className="card p-5 text-center">
        <div className="text-xs uppercase tracking-widest text-haldi">Your archetype</div>
        <p className="mt-2 font-display text-3xl font-extrabold leading-tight">{pack.title}</p>
      </div>
      <div className="card space-y-4 p-5">
        {pack.lines.map((l, i) => (
          <div key={i}>
            <div className="text-xs font-semibold uppercase tracking-widest text-haldi">{l.label}</div>
            <p className="mt-1 text-[15px] leading-relaxed">{l.text}</p>
          </div>
        ))}
      </div>
      <FeatureShare id={id} card={`/api/roast/${id}/card`} link={`/roast?from=${id}`} text={`I'm "${pack.title}" according to my kundli 💀 Roast yours:`} linkLabel="Copy roast challenge link" />
    </>
  );
}

export default function Page(props: Props) {
  return (
    <Suspense fallback={<main className="mx-auto max-w-md p-8 text-center text-cream/70">Sharpening the roast…</main>}>
      <RoastView {...props} />
    </Suspense>
  );
}
