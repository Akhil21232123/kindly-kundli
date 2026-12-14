import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Button, Skeleton, SkeletonText } from "@/components/ds";
import { ExtrasPaywall } from "@/components/extras/ExtrasPaywall";
import { CopyLink, ShareCardActions, Viewed } from "@/components/extras/Share";
import { Disclaimer, Eyebrow, Findings, LockedRows, Page, Panel, Split, Strip } from "@/components/extras/ui";
import { SealedScore } from "@/components/instrument";
import { BAND_LINE, getMembers, getSquad, joinLocked, paidResult, ROLE, SQUAD_MAX, SQUAD_MIN, squadProduct, squadTeaser, type Member } from "@/lib/features/squad";
import { anonId } from "@/lib/server";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata(): Promise<Metadata> {
  return { title: "Squad report | AstroApocalypse", robots: { index: false } };
}

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", year: "numeric" }).toUpperCase();
const short = (s: string) => (s.length > 9 ? s.slice(0, 8) + "…" : s);

/** TAB: members, in join order. Empty seats are shown as open rows (real count, no placeholders pretending to be people). */
function MemberTable({ members, me }: { members: Member[]; me: string | null }) {
  return (
    <table className="x-table">
      <caption>TAB. 01 — Members · {members.length}/{SQUAD_MAX}</caption>
      <thead><tr><th>№</th><th>Nickname</th><th className="num">Status</th></tr></thead>
      <tbody>
        {Array.from({ length: SQUAD_MAX }, (_, i) => {
          const m = members[i];
          return (
            <tr key={i} className={m && m.anon_id === me ? "is-me" : ""}>
              <td className="x-muted">{String(i + 1).padStart(2, "0")}</td>
              <td>{m ? <>{m.nick}{m.anon_id === me ? <span className="x-muted"> (you)</span> : null}</> : <span className="x-muted">Open seat</span>}</td>
              <td className="num">{m ? "JOINED" : <span className="x-muted">WAITING</span>}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/** Ink tint for a 0–100 score; skips the band where neither ink nor paper text reaches 4.5:1. */
function tint(v: number) {
  let x = Math.round(8 + v * 0.8);
  if (x > 50 && x < 65) x = x < 58 ? 50 : 65;
  return { background: `color-mix(in srgb, var(--ink) ${x}%, var(--paper))`, color: x >= 65 ? "var(--paper)" : "var(--ink)" };
}

function Heat({ members, matrix, sealed }: { members: Member[]; matrix?: (number | null)[][]; sealed?: boolean }) {
  return (
    <figure className="x-fig">
      <div className="overflow-x-auto">
        <table className="x-heat">
          <thead><tr><th aria-hidden="true" />{members.map((m) => <th key={m.position} scope="col">{short(m.nick)}</th>)}</tr></thead>
          <tbody>
            {members.map((m, i) => (
              <tr key={m.position}>
                <th scope="row">{short(m.nick)}</th>
                {members.map((_, j) => {
                  if (i === j) return <td key={j} className="diag" aria-label="same person" />;
                  if (sealed || !matrix) return <td key={j} style={{ background: "var(--paper-2)" }} aria-label="sealed"><span className="x-redact" style={{ width: 28 }} /></td>;
                  const v = matrix[i][j];
                  return <td key={j} style={v == null ? undefined : tint(v)}>{v ?? "—"}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <figcaption className="x-fig__cap"><span>FIG. 02 — Pairwise Guna Milan, out of 100</span><span>{sealed ? "Sealed" : "Darker = closer"}</span></figcaption>
    </figure>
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
  const canJoin = !locked && n < SQUAD_MAX && (!s.paid || n < SQUAD_MIN);

  const head = (
    <header className="space-y-8">
      <div>
        <Eyebrow className="x-in">Squad report · {n}/{SQUAD_MAX} in{t.archetype ? <> · <b>{t.archetype.name}</b></> : null}</Eyebrow>
        <h1 className="x-h1 x-in mt-3 break-words" style={{ "--d": "180ms" } as React.CSSProperties}>{s.name}</h1>
        {t.archetype && <p className="x-lede x-in mt-4" style={{ "--d": "260ms" } as React.CSSProperties}>{t.archetype.line}</p>}
      </div>
      <MemberTable members={members} me={me} />
    </header>
  );

  const invite = canJoin && (isMember ? (
    <Panel label={`Add ${SQUAD_MIN - n} more`} id={`${n}/${SQUAD_MAX}`}>
      <p className="x-body x-2">Each friend adds only their own details. Nobody sees anyone&apos;s birth info, only nicknames.</p>
      <CopyLink id={s.id} link={`/squad/${s.id}/join`} label="Send the invite link" primary
        text={`Join "${s.name}" on AstroApocalypse and let's see who the Drama Starter is`} event="squad_invite_sent" />
    </Panel>
  ) : (
    <Panel label="You're invited" id={`${n}/${SQUAD_MAX}`}>
      <p className="x-body x-2">Add your own details to find your role in {s.name}.</p>
      <Button href={`/squad/${s.id}/join`} variant="primary" size="L" block>Join this squad</Button>
    </Panel>
  ));

  return (
    <Page>
      <Viewed name="squad_viewed" id={s.id} props={{ paid: s.paid, n }} />
      <Strip n="SQ" name={`Squad № ${s.id} · ${s.paid ? "unsealed" : n >= SQUAD_MIN ? "ready to unlock" : "assembling"}`} right={fmtDate(s.created_at)} className="mb-8 desk:mb-12" />
      {s.paid ? (
        <Split
          main={<>{head}<Suspense fallback={<SkeletonText lines={8} />}><PaidSquad id={s.id} members={members} me={me} /></Suspense></>}
          aside={n < SQUAD_MIN ? (invite || <span />) : (
            <Panel label="Post the squad card" id="1080 PX">
              <ShareCardActions id={s.id} card={`/api/squad/${s.id}/card`} link="/squad" primary
                text={`Our squad "${s.name}" got exposed on AstroApocalypse`} linkLabel="Copy link to start a squad" />
            </Panel>
          )}
        />
      ) : n >= SQUAD_MIN ? (
        <Split
          main={<>
            {head}
            <section className="space-y-6">
              <Strip n="02" name="Group score" right={`${(n * (n - 1)) / 2} pairs checked`} />
              {/* the exact score is never sent before payment: no digits, only the redaction bar */}
              <SealedScore sealed />
              <Heat members={members} sealed />
            </section>
            <LockedRows label="Ready to unlock" rows={["Exact group score", "Who vibes with who", "Roles: Glue to Chaos Agent", "Squad share card"]} />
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
        <Split
          main={<>{head}<p className="x-notice">The report unlocks once {SQUAD_MIN} people are in. {SQUAD_MIN - n} seat{SQUAD_MIN - n === 1 ? "" : "s"} open.</p></>}
          aside={invite || <span />}
        />
      )}
      <p className="x-label mt-12"><Link href="/#check" className="x-link">Run a solo check with anyone →</Link></p>
      <Disclaimer className="mt-6" />
    </Page>
  );
}

async function PaidSquad({ id, members: all, me }: { id: string; members: Member[]; me: string | null }) {
  const s = (await getSquad(id))!;
  const res = await paidResult(s);
  if (!res) return <p className="x-notice">Unlocked. The report computes as soon as {SQUAD_MIN} people are in: {SQUAD_MIN - all.length} seat{SQUAD_MIN - all.length === 1 ? "" : "s"} open.</p>;
  const members = all.slice(0, res.n);
  return (
    <>
      <section className="space-y-6">
        <Strip n="02" name="Group score" right={`Avg Guna Milan ${res.group_total_36}/36`} />
        <SealedScore sealed={false} value={res.group_score_100} />
        <p className="x-body x-2">{BAND_LINE[res.band]}</p>
        <Heat members={members} matrix={res.matrix} />
        <table className="x-table !mt-10">
          <caption>TAB. 03 — Pairs</caption>
          <thead><tr><th>Pair</th><th className="num">Guna /36</th><th className="num">/100</th><th className="num">Nadi</th><th className="num">Bhakoot</th></tr></thead>
          <tbody>
            {res.pairs.map((p) => (
              <tr key={`${p.i}-${p.j}`}>
                <td>{short(members[p.i]?.nick ?? "?")} × {short(members[p.j]?.nick ?? "?")}</td>
                <td className="num">{p.total}</td><td className="num">{p.score_100}</td>
                <td className="num">{p.nadi ? "DOSHA" : "OK"}</td><td className="num">{p.bhakoot ? "DOSHA" : "OK"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="space-y-6">
        <Strip n="03" name="Roles" right={`${members.length} assigned`} />
        <Findings prefix="R" items={members.map((m, i) => {
          const r = ROLE[res.roles[i]];
          return { k: <>{m.nick}{m.anon_id === me ? " (you)" : ""} · <span className="x-sig">{r.label}</span></>, t: <>{r.line}<span className="x-micro mt-2 block">{r.why}</span></> };
        })} />
      </section>
    </>
  );
}

function Loading() {
  return (
    <Page>
      <Strip n="SQ" name="Squad report" right="Assembling" className="mb-8 desk:mb-12" />
      <Split main={<SkeletonText lines={10} />} aside={<Skeleton height={420} radius={0} />} />
    </Page>
  );
}

export default function SquadResultPage(props: Props) {
  return <Suspense fallback={<Loading />}><SquadView {...props} /></Suspense>;
}
