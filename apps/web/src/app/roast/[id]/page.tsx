import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Card, Mascot, Skeleton, SkeletonText } from "@/components/ds";
import { ExtrasPaywall } from "@/components/extras/ExtrasPaywall";
import { CopyLink, ShareCardActions, Viewed } from "@/components/extras/Share";
import { CardTitle, Disclaimer, FactPills, Kicker, LockedRows, Page, Split } from "@/components/extras/ui";
import { fromNick, getRoast, roastFree, roastPack } from "@/lib/features/roast";
import type { Intensity } from "@/lib/features/roastCopy";

type Props = { params: Promise<{ id: string }> };

const HEAT: Record<Intensity, string> = { mild: "Mild", medium: "Medium", spicy: "Spicy" };

export async function generateMetadata(): Promise<Metadata> {
  return { title: "Rashi Roast | AstroApocalypse", robots: { index: false } };
}

async function RoastView({ params }: Props) {
  const { id } = await params;
  const r = await getRoast(id);
  if (!r) notFound();
  const f = roastFree(r);
  const from = await fromNick(r.from_id);
  const facts = [
    { icon: "sun" as const, label: "Sun", value: f.sun },
    { icon: "moon" as const, label: "Moon", value: f.rashi },
    { icon: "star" as const, label: "Nakshatra", value: f.nakshatra },
    ...(f.lagna ? [{ icon: "pin" as const, label: "Lagna", value: f.lagna }] : []),
  ];

  const roastCard = (
    <Card elevation={3} className="relative overflow-hidden">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <Kicker>Rashi Roast · {HEAT[r.intensity]} heat</Kicker>
          <h1 className="t-h2 mt-2 break-words">{f.nick}</h1>
        </div>
        <span className="-mr-2 -mt-2 shrink-0 desk:hidden"><Mascot pose={r.paid ? "success" : "reveal"} size={88} /></span>
      </div>
      <div className="mt-4"><FactPills items={facts} /></div>
      <blockquote className="mt-6 border-l-2 border-gold-400 pl-4">
        <p className="font-display text-[22px] font-extrabold leading-snug desk:text-[28px]">&ldquo;{f.line}&rdquo;</p>
      </blockquote>
    </Card>
  );

  const friendCard = (
    <Card>
      <CardTitle icon={from ? "flame" : "bestie"}>{from ? `Roast ${from.nick} back` : "Roast a friend"}</CardTitle>
      <p className="t-body text-secondary">Send a link. They enter their own details and get roasted by their own kundli.</p>
      <div className="mt-4">
        <CopyLink id={r.id} link={`/roast?from=${r.id}`} label={from ? `Send ${from.nick} a roast-back link` : "Get the roast-a-friend link"}
          text="My kundli just roasted me. Your turn" event={from ? "roast_back_link" : "roast_friend_link"} />
      </div>
    </Card>
  );

  return (
    <Page>
      <Viewed name="roast_viewed" id={r.id} props={{ paid: r.paid }} />
      {r.paid ? (
        <Split
          main={<>{roastCard}<Suspense fallback={<Card><SkeletonText lines={6} /></Card>}><PaidPack id={r.id} /></Suspense></>}
          aside={<>
            <div className="hidden justify-center desk:flex"><Mascot pose="success" size={160} /></div>
            <Card>
              <CardTitle icon="share">Post your roast</CardTitle>
              <ShareCardActions id={r.id} card={`/api/roast/${r.id}/card`} link={`/roast?from=${r.id}`} primary
                text="My kundli roasted me. Roast yours:" linkLabel="Copy roast challenge link" />
            </Card>
            {friendCard}
          </>}
        />
      ) : (
        <Split
          main={<>
            {roastCard}
            <Card>
              <CardTitle icon="lock">Your full roast pack is written</CardTitle>
              <LockedRows rows={["Your archetype title", "Moon roast", "Nakshatra roast", "Lagna roast", "How you fight (Mars)", "Story share card"]}
                blurred="The Overthinking Group Chat Admin. Moon roast: processes feelings by talking to everyone except you." />
            </Card>
            <div className="hidden desk:block">{friendCard}</div>
          </>}
          aside={<>
            <ExtrasPaywall product="roast_pack" tier="single" targetId={r.id} payLabel="Unlock my roast"
              description={`Rashi Roast pack: ${f.nick}`}
              title="Unlock the full roast pack"
              lede={`Your archetype title is already computed from ${f.nakshatra} nakshatra. One tap and it's yours.`}
              perks={[
                { icon: "star", text: "Your archetype title" },
                { icon: "moon", text: "Moon, nakshatra and lagna roasts" },
                { icon: "flame", text: "How you fight, by Mars" },
                { icon: "story", text: "HD Story card to post" },
              ]} />
            <div className="desk:hidden">{friendCard}</div>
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
    <>
      <Card className="text-center">
        <Kicker>Your archetype</Kicker>
        <p className="t-h2 mt-2 text-gold-400">{pack.title}</p>
      </Card>
      <Card>
        <ol className="space-y-6">
          {pack.lines.map((l, i) => (
            <li key={i} className="flex gap-4">
              <span className="t-data mt-1 w-6 shrink-0 text-nebula-400">{String(i + 1).padStart(2, "0")}</span>
              <div>
                <p className="t-kicker">{plainLabel(l.label)}</p>
                <p className="t-body mt-1">{l.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </Card>
    </>
  );
}

/** Pack labels carry an emoji prefix in lib copy; icons only in the UI (PRD 03 §2.3). */
const plainLabel = (s: string) => s.replace(/^[^\p{L}\p{N}]+/u, "");

function Loading() {
  return (
    <Page>
      <Split
        main={<Card className="flex flex-col items-center gap-4 py-10 text-center"><Mascot pose="reading" size={120} /><p className="t-body text-secondary">Sharpening the roast…</p></Card>}
        aside={<Skeleton height={420} radius={24} />}
      />
    </Page>
  );
}

export default function RoastPage(props: Props) {
  return <Suspense fallback={<Loading />}><RoastView {...props} /></Suspense>;
}
