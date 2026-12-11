import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Button, Card, Icon, Mascot, Skeleton, SkeletonText, type IconName } from "@/components/ds";
import { ExtrasPaywall } from "@/components/extras/ExtrasPaywall";
import { CopyLink, ShareCardActions, Viewed } from "@/components/extras/Share";
import { CardTitle, Disclaimer, Kicker, LockedRows, Page, Split } from "@/components/extras/ui";
import type { SquadRole } from "@/lib/features/astro";
import { BAND_LINE, getMembers, getSquad, joinLocked, paidResult, ROLE, SQUAD_MAX, SQUAD_MIN, squadProduct, squadTeaser, type Member } from "@/lib/features/squad";
import { anonId } from "@/lib/server";

type Props = { params: Promise<{ id: string }> };

const ROLE_ICON: Record<SquadRole, IconName> = { glue: "bestie", drama_starter: "flame", peacemaker: "lifebuoy", planner: "clock", chaos_agent: "refresh" };

export async function generateMetadata(): Promise<Metadata> {
  return { title: "Squad report | AstroApocalypse", robots: { index: false } };
}

function MemberList({ members, me, n }: { members: Member[]; me: string | null; n: number }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {members.map((m) => (
        <li key={m.position} className="inline-flex min-h-10 items-center gap-2 rounded-pill border border-subtle bg-surface-3 px-3">
          <Icon name="bestie" size={16} className="text-lime-400" />
          <span className="t-micro font-semibold">{m.nick}{m.anon_id === me ? " (you)" : ""}</span>
        </li>
      ))}
      {Array.from({ length: Math.max(0, SQUAD_MIN - n) }, (_, i) => (
        <li key={"e" + i} className="inline-flex min-h-10 items-center gap-2 rounded-pill border border-dashed border-border-default px-3 text-muted">
          <Icon name="clock" size={16} /><span className="t-micro">Waiting for a friend</span>
        </li>
      ))}
    </ul>
  );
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
  const product = squadProduct(n); // server-side: the product follows the member count
  const t = squadTeaser(s);
  const canJoin = !s.paid && !locked && n < SQUAD_MAX;

  const header = (
    <Card elevation={3}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <Kicker>Squad report · <span className="t-mono-inline">{n}/{SQUAD_MAX}</span></Kicker>
          <h1 className="t-h2 mt-2 break-words">{s.name}</h1>
        </div>
        <span className="-mr-2 -mt-2 shrink-0 desk:hidden"><Mascot pose={s.paid ? "success" : n >= SQUAD_MIN ? "reveal" : "wait"} size={80} /></span>
      </div>
      <div className="mt-5"><MemberList members={members} me={me} n={n} /></div>
    </Card>
  );

  const invite = canJoin && (isMember ? (
    <Card>
      <CardTitle icon="whatsapp">Add {SQUAD_MIN - n} more to unlock the squad report</CardTitle>
      <p className="t-body text-secondary">Each friend adds only their own details. Nobody sees anyone&apos;s birth info, only nicknames.</p>
      <div className="mt-4">
        <CopyLink id={s.id} link={`/squad/${s.id}/join`} label="Send the invite link" primary
          text={`Join "${s.name}" on AstroApocalypse and let's see who the Drama Starter is`} event="squad_invite_sent" />
      </div>
    </Card>
  ) : (
    <Card>
      <CardTitle icon="bestie">You&apos;re invited</CardTitle>
      <p className="t-body text-secondary">Add your own details to find your role in {s.name}.</p>
      <div className="mt-4"><Button href={`/squad/${s.id}/join`} variant="primary" size="L" block>Join this squad</Button></div>
    </Card>
  ));

  return (
    <Page>
      <Viewed name="squad_viewed" id={s.id} props={{ paid: s.paid, n }} />
      {s.paid ? (
        <Split
          main={<>{header}<Suspense fallback={<Card><SkeletonText lines={6} /></Card>}><PaidSquad id={s.id} members={members} me={me} /></Suspense></>}
          aside={<>
            <div className="hidden justify-center desk:flex"><Mascot pose="success" size={160} /></div>
            <Card>
              <CardTitle icon="share">Post the squad card</CardTitle>
              <ShareCardActions id={s.id} card={`/api/squad/${s.id}/card`} link="/squad" primary
                text={`Our squad "${s.name}" got exposed on AstroApocalypse`} linkLabel="Copy link to start a squad" />
            </Card>
          </>}
        />
      ) : n >= SQUAD_MIN ? (
        <Split
          main={<>
            {header}
            <Card className="text-center">
              <Kicker>Squad archetype</Kicker>
              {t.archetype ? (
                <>
                  <p className="t-h2 mt-2">{t.archetype.name}</p>
                  <p className="t-body mx-auto mt-2 max-w-[44ch] text-secondary">{t.archetype.line}</p>
                </>
              ) : <p className="t-body mt-2 text-secondary">Calculating…</p>}
              <p className="t-micro mt-6 text-muted">Group score</p>
              {/* the exact score is never sent before payment: this is a decoy glyph, blurred */}
              <p className="t-score-xl mt-1 text-lime-400"><span className="blur-lock" aria-hidden="true">88</span><span className="t-data text-muted">/100</span></p>
              <p className="t-micro mt-2 text-muted"><span className="t-mono-inline">{n}</span> members · <span className="t-mono-inline">{(n * (n - 1)) / 2}</span> pairs checked</p>
            </Card>
            <Card>
              <CardTitle icon="lock">Ready to unlock</CardTitle>
              <LockedRows rows={["Exact group score", "Who vibes with who", "Roles: Glue to Chaos Agent", "Squad share card"]} />
            </Card>
          </>}
          aside={product ? (
            <ExtrasPaywall product={product} tier="squad" targetId={s.id} payLabel="Unlock the squad report"
              description={`Squad report: ${s.name}`}
              title="Unlock for the whole squad"
              lede={`One person pays, all ${n} of you see it. The roles are already assigned.`}
              perks={[
                { icon: "score", text: "Exact group score out of 100" },
                { icon: "koota", text: "Who vibes with who, pair by pair" },
                { icon: "bestie", text: "Everyone's role, with the chart reason" },
                { icon: "story", text: "Squad share card" },
              ]} />
          ) : null}
        />
      ) : (
        <div className="mx-auto max-w-[640px] space-y-5">
          {header}
          {invite}
          <Card tone="low" className="flex items-center gap-4">
            <Mascot pose="pending" size={64} animated={false} decorative />
            <p className="t-body text-secondary">The report unlocks once {SQUAD_MIN} people are in. We&apos;ll keep the seat warm.</p>
          </Card>
        </div>
      )}
      <p className="t-micro mt-8 text-center"><Link href="/#check" className="t-link">Run a solo check with anyone</Link></p>
      <Disclaimer className="mt-4" />
    </Page>
  );
}

/** Pairwise heat: lime for high, pink for low (data colours, tinted into the surface; never a solid CTA fill). */
function cellStyle(v: number | null) {
  if (v == null) return { background: "var(--surface-1)" };
  const raw = Math.round(35 + (Math.abs(v - 50) / 50) * 60);
  // Tint steps chosen so the number keeps ≥ 4.5:1: pink stays ≤ 70% under bone text; lime skips 43–49% (no text colour passes there).
  if (v < 50) return { background: `color-mix(in srgb, var(--pink-500) ${Math.min(raw, 70)}%, var(--surface-1))`, color: "var(--text-primary)" };
  const pct = raw < 43 ? raw : Math.max(raw, 50);
  return { background: `color-mix(in srgb, var(--lime-400) ${pct}%, var(--surface-1))`, color: pct >= 50 ? "var(--text-on-cta)" : "var(--text-primary)" };
}

async function PaidSquad({ id, members: all, me }: { id: string; members: Member[]; me: string | null }) {
  const s = (await getSquad(id))!;
  const res = await paidResult(s);
  if (!res) return null;
  const members = all.slice(0, res.n);
  const arch = squadTeaser({ ...s, result: res }).archetype!;
  return (
    <>
      <Card className="text-center">
        <Kicker>{arch.name}</Kicker>
        <p className="t-score-xl mt-2 text-lime-400">{res.group_score_100}<span className="t-data text-muted">/100</span></p>
        <p className="t-micro mt-1 text-muted">Average Guna Milan <span className="t-mono-inline text-primary">{res.group_total_36}/36</span></p>
        <p className="t-body mx-auto mt-4 max-w-[52ch] text-secondary">{arch.line} {BAND_LINE[res.band]}</p>
      </Card>

      <Card>
        <CardTitle icon="bestie">Roles</CardTitle>
        <ul className="space-y-3">
          {members.map((m, i) => {
            const r = ROLE[res.roles[i]];
            return (
              <li key={m.position} className="rounded-sm border border-subtle bg-surface-1 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="t-body-strong">{m.nick}{m.anon_id === me ? " (you)" : ""}</span>
                  <span className="t-micro inline-flex items-center gap-1.5 font-bold text-lime-400"><Icon name={ROLE_ICON[res.roles[i]]} size={16} />{r.label}</span>
                </div>
                <p className="t-body mt-2">{r.line}</p>
                <p className="t-micro mt-1 text-muted">{r.why}</p>
              </li>
            );
          })}
        </ul>
      </Card>

      <Card>
        <CardTitle icon="koota">Who vibes with who</CardTitle>
        <div className="overflow-x-auto">
          <table className="w-full border-separate border-spacing-1.5 text-center">
            <thead>
              <tr><th aria-hidden="true" />{members.map((m) => <th key={m.position} scope="col" className="t-micro max-w-16 truncate font-semibold text-secondary">{m.nick.slice(0, 8)}</th>)}</tr>
            </thead>
            <tbody>
              {members.map((m, i) => (
                <tr key={m.position}>
                  <th scope="row" className="t-micro max-w-20 truncate pr-2 text-left font-semibold text-secondary">{m.nick.slice(0, 8)}</th>
                  {members.map((_, j) => {
                    const v = res.matrix[i][j];
                    return <td key={j} className="t-data h-12 rounded-xs font-bold" style={cellStyle(v)}>{v ?? ""}</td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="t-micro mt-3 text-muted">Pairwise Guna Milan out of 100. Lime = besties by the stars. Pink = sparks fly.</p>
      </Card>
    </>
  );
}

function Loading() {
  return (
    <Page>
      <Split main={<Card className="flex flex-col items-center gap-4 py-10 text-center"><Mascot pose="reading" size={120} /><p className="t-body text-secondary">Assembling the squad…</p></Card>}
        aside={<Skeleton height={420} radius={24} />} />
    </Page>
  );
}

export default function SquadResultPage(props: Props) {
  return <Suspense fallback={<Loading />}><SquadView {...props} /></Suspense>;
}
