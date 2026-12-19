import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Lost in space", robots: { index: false } };

/** 404: the same film look, no sky renderer (keeps a wrong link cheap). */
export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-[560px] flex-1 flex-col justify-center gap-5 px-6 py-24">
      <p className="f-deva">शून्य</p>
      <h1 className="f-title f-title--l">This page drifted <em>out of orbit</em>.</h1>
      <p className="f-cap" style={{ fontSize: 16 }}>
        The link may be old or mistyped. Everything you made is under <Link href="/me" style={{ textDecoration: "underline" }}>My profile</Link>.
      </p>
      <div className="mt-4 flex flex-col gap-3">
        <Link href="/?start=1" className="f-btn f-btn--solid">Make my kundli <span aria-hidden>→</span></Link>
        <Link href="/check" className="f-btn f-btn--line">Kundli milan <span aria-hidden>→</span></Link>
        <Link href="/forecast" className="f-btn f-btn--line">See my year ahead <span aria-hidden>→</span></Link>
        <Link href="/daily" className="f-btn f-btn--line">Daily Kalesh <span aria-hidden>→</span></Link>
      </div>
    </main>
  );
}
