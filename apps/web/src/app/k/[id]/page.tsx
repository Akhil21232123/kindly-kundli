import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { Go } from "@/components/ux/Go";
import { CosmicLoader } from "@/components/loader/CosmicLoader";
import { CrushView, type CrushState } from "@/components/growth/CrushView";
import { getServerUser } from "@/lib/auth-server";
import { getCosmicId, listMySkies } from "@/lib/cosmic";
import { getCrush, isSender, LINK_DAYS } from "@/lib/crush";
import { anonId, track } from "@/lib/server";

type P = { params: Promise<{ id: string }> };

// The preview never names the sender (and never shows their sky), whatever they chose.
export const metadata: Metadata = {
  title: "Someone wants to check their compatibility with you",
  description: "An anonymous kundli match invite. Add your sky for the free match, or tap Not interested. Free, no sign-up.",
  robots: { index: false },
};

export default function Page(p: P) {
  return <main className="contents"><Suspense fallback={<CosmicLoader kind="page" overlay={false} label="Opening the link" />}><Crush {...p} /></Suspense></main>;
}

async function Crush({ params }: P) {
  await connection();
  const { id } = await params;
  const c = await getCrush(id);
  if (!c) notFound();
  const [anon, user] = await Promise.all([anonId(false), getServerUser().catch(() => null)]);
  // the sender opening their own link goes back to their sky, where the link's status and reveal live
  if (isSender(c, anon, user?.id ?? null)) return <Go to={`/id/${c.from_cosmic}#anon`} />;
  const from = c.reveal ? (await getCosmicId(c.from_cosmic))?.nick ?? null : null;
  let s: CrushState;
  if (c.status === "declined" || c.expired) s = { kind: "closed" };
  else if (c.status === "matched") s = c.to_anon && c.to_anon === anon && c.check_id ? { kind: "answered", from, checkId: c.check_id, asked: c.asked, reveal: c.reveal } : { kind: "used" };
  else {
    s = { kind: "open", from, days: LINK_DAYS };
    await track("crush_opened", { anon, scanId: id });
  }
  const skies = s.kind === "open" ? (await listMySkies(anon)).filter((k) => k.own).map((k) => ({ id: k.id, nick: k.nick, rashi: k.rashi })) : [];
  return <CrushView id={id} s={s} skies={skies} />;
}
