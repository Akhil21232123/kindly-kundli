import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Button } from "@/components/ds";
import type { Chart } from "@/lib/astro";
import { q } from "@/lib/db";
import { ChallengeCheck } from "./ChallengeCheck";
import "@/components/check/check.css";

type Props = { params: Promise<{ id: string }> };

export const metadata: Metadata = {
  title: "You've been challenged | AstroApocalypse",
  description: "Kindly check your kundli before you text back.",
  robots: { index: false },
};

async function Challenge({ params }: Props) {
  const { id } = await params;
  if (!/^[A-Za-z0-9]{6,16}$/.test(id)) notFound();
  // Only derived chart labels are read here; the sharer's raw birth date/time/place never reach the browser.
  const rows = await q<{ nick: string; hide_names: boolean; chart: Chart; expired: boolean }>(
    `select case owner_side when 'b' then b_nick else a_nick end as nick, hide_names,
            case owner_side when 'b' then result->'b' else result->'a' end as chart,
            (case owner_side when 'b' then b_input else a_input end) = '{}'::jsonb as expired
       from scans where id=$1`,
    [id],
  );
  const s = rows[0];
  if (!s) notFound();
  const nick = s.hide_names ? "Your friend" : s.nick;

  if (s.expired) {
    return (
      <div className="ck-cover">
        <div className="ck-headstrip"><span>Challenge № {id.toUpperCase()}</span><span>Expired</span></div>
        <h1 className="ck-names" style={{ fontSize: "clamp(40px, 11vw, 72px)" }}>This challenge expired</h1>
        <p className="ck-sub" style={{ margin: "8px 0 24px" }}>Birth details auto-delete after 30 days, so this link can&apos;t be used anymore.</p>
        <Button href="/#check" variant="primary">Start your own check →</Button>
      </div>
    );
  }
  return (
    <>
      <div className="ck-cover">
        <div className="ck-headstrip"><span>Challenge № {id.toUpperCase()}</span><span>Sealed until you answer</span></div>
        <h1 className="ck-names">{nick}<span className="ck-x" aria-label="and">×</span><br />you?</h1>
        <p className="t-body" style={{ margin: "0 0 4px", color: "var(--ink-2)", maxWidth: "52ch" }}>{nick} wants to check your kundli. Enter only your own details; theirs are already in. You&apos;ll both see how the stars match.</p>
      </div>
      <div className="ck-sec" style={{ marginTop: 24 }}>
        <div className="ck-sech"><span>Tab. 01 — {nick}&apos;s chart</span><span>Sidereal, Lahiri</span></div>
        <table className="ck-table">
          <tbody>
            <tr><td className="k">Sun · western</td><td>{s.chart.sun_sign_western}</td></tr>
            <tr><td className="k">Moon rashi</td><td>{s.chart.moon.rashi}</td></tr>
            <tr><td className="k">Nakshatra</td><td>{s.chart.moon.nakshatra}</td></tr>
          </tbody>
        </table>
      </div>
      <div className="ck-sec" style={{ marginTop: 28 }}>
        <ChallengeCheck scanId={id} sharerNick={nick} />
      </div>
    </>
  );
}

export default function Page(props: Props) {
  return (
    <main className="ck-page" style={{ maxWidth: 600 }}>
      <Suspense fallback={<div className="ck-cover" aria-busy="true"><div className="ck-headstrip"><span>Challenge № ········</span><span>Loading</span></div><span className="ck-skel" style={{ height: 56, width: "60%", marginTop: 20 }} /></div>}>
        <Challenge {...props} />
      </Suspense>
      <p className="ck-legal" style={{ textAlign: "center", marginTop: 32 }}>For entertainment only. Not advice on health, money, relationships or marriage.</p>
    </main>
  );
}
