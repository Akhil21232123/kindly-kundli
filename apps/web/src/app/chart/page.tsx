/**
 * "My Chart" (header, owner spec 17 Dec): this person's skies if they have any (My skies), else the birth form on the
 * landing. Found by this device's anon cookie plus the signed-in account.
 */
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { CosmicLoader } from "@/components/loader/CosmicLoader";
import { getServerUser } from "@/lib/auth-server";
import { listMySkies } from "@/lib/cosmic";
import { anonId } from "@/lib/server";

export const metadata: Metadata = { title: "My chart", robots: { index: false } };

export default function Page() {
  return <Suspense fallback={<CosmicLoader kind="page" overlay={false} label="Finding your chart" />}><Go /></Suspense>;
}

async function Go(): Promise<null> {
  await connection();
  const [anon, user] = await Promise.all([anonId(false), getServerUser().catch(() => null)]);
  const skies = await listMySkies(anon, user?.id ?? null, 1);
  redirect(skies.length ? "/me" : "/?start=1");
}
