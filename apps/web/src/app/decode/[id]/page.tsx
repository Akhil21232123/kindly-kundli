import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { Card, Icon, Mascot, Skeleton, SkeletonText, type IconName } from "@/components/ds";
import { CHIP_ICON } from "@/components/extras/chipIcons";
import { ExtrasPaywall } from "@/components/extras/ExtrasPaywall";
import { CopyLink, Viewed } from "@/components/extras/Share";
import { CardTitle, Disclaimer, Kicker, LockedRows, Page, Split } from "@/components/extras/ui";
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

  const causeCard = (
    <Card elevation={3}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <Kicker>Kalesh Decoder · {d.a_nick} × {d.b_nick}</Kicker>
          <ul className="mt-3 flex flex-wrap gap-2">
            {d.chips.map((c) => {
              const x = CHIPS.find((y) => y.id === c);
              return x && (
                <li key={c} className="inline-flex min-h-9 items-center gap-2 rounded-pill border border-subtle bg-surface-3 px-3 py-1.5">
                  <Icon name={CHIP_ICON[c]} size={16} className="text-gold-400" /><span className="t-micro">{x.label}</span>
                </li>
              );
            })}
          </ul>
        </div>
        <span className="-mr-2 -mt-2 shrink-0 desk:hidden"><Mascot pose={d.paid ? "confident" : "reading"} size={88} /></span>
      </div>
      <div className="mt-6 border-t border-subtle pt-5">
        <p className="t-kicker" style={{ color: "var(--nebula-400)" }}>Kalesh cause</p>
        <h1 className="t-h2 mt-2">{cause.headline}</h1>
        <p className="t-body mt-3 text-secondary">{cause.body}</p>
        {cause.bonus && <p className="t-micro mt-3 text-muted">{cause.bonus}</p>}
      </div>
    </Card>
  );

  const share = (
    <Card>
      <CardTitle icon="share">Send the decoder to a friend</CardTitle>
      <p className="t-body text-secondary">They get their own free decode. Your details stay yours.</p>
      <div className="mt-4"><CopyLink id={d.id} link="/decode" label="Share the decoder" text="This app explained our fight using actual planets" event="decode_link_copied" /></div>
    </Card>
  );

  return (
    <Page>
      <Viewed name="decode_viewed" id={d.id} props={{ paid: d.paid }} />
      {d.paid ? (
        <Split
          main={<>{causeCard}<Suspense fallback={<Card><SkeletonText lines={6} /></Card>}><PaidDecode id={d.id} /></Suspense></>}
          aside={<><div className="hidden justify-center desk:flex"><Mascot pose="confident" size={160} /></div>{share}</>}
        />
      ) : (
        <Split
          main={<>
            {causeCard}
            <Card>
              <CardTitle icon="lock">The full decode is ready</CardTitle>
              <LockedRows rows={["Kalesh level /10", "What they need", "What to say", "What NOT to say", "Peace offering", "Other clashes"]}
                blurred={<>Kalesh level 7/10. Say: &ldquo;I don&apos;t want to win this.&rdquo; Don&apos;t say: &ldquo;calm down&rdquo;.</>} />
            </Card>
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
    <>
      <Card>
        <div className="flex items-end justify-between gap-4">
          <div>
            <Kicker>Kalesh level</Kicker>
            <p className="t-h4 mt-1">{rep.levelLabel}</p>
          </div>
          <p className="t-score-xl text-gold-400">{rep.level}<span className="t-data text-muted">/10</span></p>
        </div>
        <div className="mt-4 flex gap-1.5" role="img" aria-label={`Kalesh level ${rep.level} of 10`}>
          {Array.from({ length: 10 }, (_, i) => (
            <span key={i} className={`h-3 flex-1 rounded-pill ${i < rep.level ? (i >= 7 ? "bg-coral-500" : i >= 4 ? "bg-saffron-500" : "bg-gold-400") : "bg-surface-3"}`} />
          ))}
        </div>
      </Card>
      <Block icon="lifebuoy" title="What they actually need"><p className="t-body">{rep.need}</p><p className="t-micro mt-2 text-muted">{rep.needWhy}</p></Block>
      <Block icon="story" title="What to say">
        <ul className="space-y-2">{rep.say.map((s, i) => <li key={i} className="t-body flex gap-3"><Icon name="check" size={18} className="mt-1 shrink-0 text-success-500" />{s}</li>)}</ul>
      </Block>
      <Block icon="flag" title="What NOT to say">
        <ul className="space-y-2">{rep.avoid.map((s, i) => <li key={i} className="t-body flex gap-3"><Icon name="close" size={18} className="mt-1 shrink-0 text-error-400" />{s}</li>)}</ul>
      </Block>
      <Block icon="star" title="Peace offering"><p className="t-body">{rep.peace}</p></Block>
      {rep.others.length > 0 && <Block icon="moon" title="Also clashing"><p className="t-body text-secondary">{rep.others.join(" · ")}</p></Block>}
    </>
  );
}

function Block({ icon, title, children }: { icon: IconName; title: string; children: ReactNode }) {
  return <Card><CardTitle icon={icon}>{title}</CardTitle>{children}</Card>;
}

function Loading() {
  return (
    <Page>
      <Split
        main={<Card className="flex flex-col items-center gap-4 py-10 text-center"><Mascot pose="reading" size={120} /><p className="t-body text-secondary">Reading today&apos;s sky…</p></Card>}
        aside={<Skeleton height={420} radius={24} />}
      />
    </Page>
  );
}

export default function DecodeResultPage(props: Props) {
  return <Suspense fallback={<Loading />}><DecodeView {...props} /></Suspense>;
}
