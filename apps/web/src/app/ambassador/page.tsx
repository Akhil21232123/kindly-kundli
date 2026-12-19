import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { CosmicLoader } from "@/components/loader/CosmicLoader";
import { BtnLink, Caption, Title } from "@/components/film";
import { AmbassadorForm, AmbassadorShare, AmbassadorSignIn } from "@/components/growth/AmbassadorForm";
import "@/components/growth/growth.css";
import { ambassadorPanel } from "@/lib/ambassador";
import { authAvailable, getServerUser } from "@/lib/auth-server";
import { REFERRAL_MONTHLY_CAP } from "@/lib/referral";
import { SITE_URL } from "@/lib/site/url";

export const metadata: Metadata = {
  title: "Campus ambassadors",
  description: "Bring AstroApocalypse to your college: your own campus link, real counts of who joined, rewards in match credits.",
  alternates: { canonical: "/ambassador" },
};

export default function Page() {
  return (
    <main className="amb">
      <header className="gp-head">
        <p className="f-deva" lang="hi">कैंपस</p>
        <Title size="l">Campus <em>ambassadors</em></Title>
        <p className="gp-lede">Bring real Vedic astrology to your college. You get your own campus link; every friend who joins through it and buys their first report earns you a free full match (and them one too).</p>
      </header>
      <ul>
        <li>Rewards are match credits, the same as inviting a friend: up to {REFERRAL_MONTHLY_CAP} a month, usable 24 hours after their purchase.</li>
        <li>No cash, no commission, no targets. Share it the way you would anything you like; please don&apos;t spam groups or post on behalf of the college.</li>
        <li>Your name, college and email stay private: only we see them, to reach you. Email us any time to delete them.</li>
      </ul>
      <Suspense fallback={<CosmicLoader kind="page" overlay={false} label="Opening" />}><Body /></Suspense>
    </main>
  );
}

async function Body() {
  await connection();
  const user = await getServerUser();
  if (!user) return authAvailable() ? <AmbassadorSignIn /> : <Caption>Sign-in isn&apos;t available right now. Try again later.</Caption>;
  const p = await ambassadorPanel(user.id);
  if (!p) return <AmbassadorForm email={user.email} />;
  const link = p.stats ? `${SITE_URL}/r/${p.stats.code}` : null;
  return (
    <section className="gp-head" aria-labelledby="amb-t">
      <h2 id="amb-t" className="gp-h2">You&apos;re in, {p.a.name.split(" ")[0]}{p.a.college ? ` from ${p.a.college}` : ""}</h2>
      {p.stats && (
        <div className="amb-stats">
          <div><b>{p.stats.joined}</b><span>joined through your link</span></div>
          <div><b>{p.stats.bought}</b><span>bought a first report</span></div>
          <div><b>{p.stats.earned}</b><span>match credits earned{p.stats.pending ? ` (${p.stats.pending} on hold 24 h)` : ""}</span></div>
        </div>
      )}
      {link && <p className="cr-link">{link}</p>}
      {link && <AmbassadorShare link={link} />}
      <BtnLink href="/me" variant="text">See it on My profile</BtnLink>
    </section>
  );
}
