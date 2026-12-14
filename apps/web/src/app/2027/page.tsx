import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { BtnLink, Caption, Title } from "@/components/film";
import { q } from "@/lib/db";
import { anonId } from "@/lib/server";

export const metadata: Metadata = { title: "Your 2027", description: "Your 2027 by Gochar from your Chandra, Sade Sati / Dhaiya and your dasha periods. Free preview." };

export default function Page() {
  return <Suspense fallback={null}><Pick /></Suspense>;
}

async function Pick() {
  await connection();
  const anon = await anonId(false);
  if (anon) {
    const y = (await q<{ id: string }>(`select id from years where anon_id=$1 order by created_at desc limit 1`, [anon]))[0];
    if (y) redirect(`/2027/${y.id}`);
    const c = (await q<{ id: string }>(`select id from cosmic_ids where anon_id=$1 order by created_at desc limit 1`, [anon]))[0];
    if (c) redirect(`/2027/new?c=${c.id}`);
  }
  return (
    <div className="yq f-grain">
      <div className="yq-body">
        <Caption tone="bright">Your 2027</Caption>
        <Title size="l">Your year starts with <em>your sky.</em></Title>
        <p className="yq-sub">2027 is read from where your Chandra was the night you were born. Rewind your sky first; it takes 30 seconds.</p>
        <BtnLink href="/" block glyph="↺">Rewind my sky</BtnLink>
      </div>
    </div>
  );
}
