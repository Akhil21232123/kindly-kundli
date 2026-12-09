import Logo from "@/components/Logo";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Paywall from "@/components/Paywall";
import Disclaimer from "@/components/features/Disclaimer";
import FeatureShare, { CopyLink } from "@/components/features/FeatureShare";
import Viewed from "@/components/features/Viewed";
import { PRODUCTS } from "@/lib/products";
import { anonId } from "@/lib/server";
import { BAND_LINE, getMembers, getSquad, joinLocked, paidResult, ROLE, SQUAD_MAX, SQUAD_MIN, squadProduct, squadTeaser, type Member } from "@/lib/features/squad";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata(): Promise<Metadata> {
  return { title: "Squad report | AstroApocalypse", robots: { index: false } };
}

async function SquadView({ params }: Props) {
  const { id } = await params;
  const s = await getSquad(id);
  if (!s) notFound();
  const members = await getMembers(id);
  const me = await anonId(false);
  const isMember = members.some((m) => m.anon_id === me);
  const locked = await joinLocked(s);
  const n = members.length;
  const product = squadProduct(n); // server-side: price follows the member count
  const t = squadTeaser(s);

  return (
    <main className="mx-auto w-full max-w-md space-y-5 px-5 pb-28 pt-6">
      <Logo />
      <Viewed name="squad_viewed" id={s.id} props={{ paid: s.paid, n }} />
      <div className="text-xs uppercase tracking-widest text-haldi">Squad report · {n}/{SQUAD_MAX}</div>
      <h1 className="font-display text-3xl font-extrabold">{s.name}</h1>

      <div className="card p-4">
        <div className="text-xs uppercase tracking-widest text-cream/60">Members</div>
        <div className="mt-2 flex flex-wrap gap-2">
          {members.map((m) => <span key={m.position} className="rounded-full bg-white/10 px-3 py-1 text-sm">{m.nick}{m.anon_id === me ? " (you)" : ""}</span>)}
          {Array.from({ length: Math.max(0, SQUAD_MIN - n) }, (_, i) => <span key={"e" + i} className="rounded-full border border-dashed border-white/25 px-3 py-1 text-sm text-cream/50">waiting…</span>)}
        </div>
      </div>

      {!s.paid && !locked && n < SQUAD_MAX && (
        isMember ? (
          <div className="card space-y-3 p-5">
            <div className="font-display text-lg font-extrabold">{n < SQUAD_MIN ? `Add ${SQUAD_MIN - n} more to unlock the squad report` : "Invite more (up to 6)"}</div>
            <p className="text-sm text-cream/75">Each friend adds only their own details. Nobody sees anyone&apos;s birth info, only nicknames.</p>
            <CopyLink id={s.id} link={`/squad/${s.id}/join`} label="Copy squad invite link" text={`Join "${s.name}" on AstroApocalypse and let's see who the Drama Starter is 👀`} event="squad_invite_sent" primary />
          </div>
        ) : (
          <a href={`/squad/${s.id}/join`} className="btn-primary">Join this squad</a>
        )
      )}

      {n >= SQUAD_MIN && !s.paid && (
        <>
          <div className="card space-y-2 p-5 text-center">
            <div className="text-xs uppercase tracking-widest text-haldi">Squad archetype</div>
            {t.archetype ? (
              <>
                <div className="font-display text-2xl font-extrabold">{t.archetype.name}</div>
                <p className="text-sm text-cream/80">{t.archetype.line}</p>
              </>
            ) : <p className="text-sm text-cream/70">Calculating…</p>}
            <div className="pt-3 text-sm text-cream/70">Group score</div>
            {/* exact score never sent before payment */}
            <div className="font-display text-7xl font-extrabold text-haldi"><span className="blur-lock">88</span><span className="text-2xl text-cream/70">/100</span></div>
            <div className="text-xs text-cream/60">{n} members · {n * (n - 1) / 2} pairs checked</div>
          </div>
          <div className="card p-5">
            <div className="font-display text-lg font-extrabold">Unlock for the whole squad</div>
            <ul className="mt-3 grid grid-cols-2 gap-2 text-sm">
              {["Group score", "Who vibes with who (matrix)", "Roles: Glue to Chaos Agent", "Squad archetype verdict", "Squad share card", "Everyone can see it"].map((l) => (
                <li key={l} className="rounded-xl bg-white/5 px-3 py-2">🔒 {l}</li>
              ))}
            </ul>
          </div>
          {product && <Paywall product={product} targetId={s.id} pricePaise={PRODUCTS[product].paise}
            cta={`Unlock squad report (${n})`} stickyNote={`One pays, ${n} see it`} description={`Squad report: ${s.name}`} />}
        </>
      )}

      {s.paid && <PaidSquad id={s.id} members={members} me={me} />}
      <a href="/" className="block text-center text-sm underline">Run a solo check with anyone →</a>
      <Disclaimer />
    </main>
  );
}

function cellColor(v: number) {
  // low = coral, high = haldi
  const a = 0.25 + (v / 100) * 0.75;
  return v >= 50 ? `rgba(255,209,102,${a})` : `rgba(255,95,109,${1.05 - a})`;
}

async function PaidSquad({ id, members: all, me }: { id: string; members: Member[]; me: string | null }) {
  const s = (await getSquad(id))!;
  const res = await paidResult(s);
  if (!res) return null;
  const members = all.slice(0, res.n);
  const arch = squadTeaser({ ...s, result: res }).archetype!;
  return (
    <>
      <div className="card p-6 text-center">
        <div className="text-xs uppercase tracking-widest text-haldi">{arch.name}</div>
        <div className="font-display text-8xl font-extrabold text-haldi">{res.group_score_100}<span className="text-2xl text-cream/70">/100</span></div>
        <div className="text-sm text-cream/70">Average Guna Milan: <b>{res.group_total_36}/36</b></div>
        <p className="mt-3 text-sm">{arch.line} {BAND_LINE[res.band]}</p>
      </div>

      <div className="card space-y-3 p-5">
        <div className="font-display text-lg font-extrabold">Roles</div>
        {members.map((m, i) => {
          const r = ROLE[res.roles[i]];
          return (
            <div key={m.position} className="rounded-2xl bg-white/5 p-3">
              <div className="flex items-center justify-between"><span className="font-semibold">{m.nick}{m.anon_id === me ? " (you)" : ""}</span><span className="text-sm text-haldi">{r.emoji} {r.label}</span></div>
              <p className="mt-1 text-sm text-cream/80">{r.line}</p>
              <p className="text-xs text-cream/55">{r.why}</p>
            </div>
          );
        })}
      </div>

      <div className="card p-5">
        <div className="font-display text-lg font-extrabold">Who vibes with who</div>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full border-separate border-spacing-1 text-center text-xs">
            <thead><tr><th />{members.map((m) => <th key={m.position} className="max-w-14 truncate font-semibold text-cream/70">{m.nick.slice(0, 6)}</th>)}</tr></thead>
            <tbody>
              {members.map((m, i) => (
                <tr key={m.position}>
                  <th className="max-w-16 truncate pr-1 text-left font-semibold text-cream/70">{m.nick.slice(0, 8)}</th>
                  {members.map((_, j) => {
                    const v = res.matrix[i][j];
                    return <td key={j} className="h-10 rounded-lg font-bold text-ink" style={{ background: v == null ? "rgba(255,255,255,0.05)" : cellColor(v) }}>{v ?? ""}</td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-cream/60">Pairwise Guna Milan out of 100. Gold = besties by the stars. Pink = sparks fly.</p>
      </div>

      <FeatureShare id={id} card={`/api/squad/${id}/card`} link="/squad" text={`Our squad "${s.name}" scored ${res.group_score_100}/100 on AstroApocalypse 💀`} linkLabel="Copy link to start a squad" />
    </>
  );
}

export default function Page(props: Props) {
  return (
    <Suspense fallback={<main className="mx-auto max-w-md p-8 text-center text-cream/70">Assembling the squad…</main>}>
      <SquadView {...props} />
    </Suspense>
  );
}
