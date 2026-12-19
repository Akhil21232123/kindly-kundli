"use client";
/**
 * Any page that fails to render on the server (database or engine hiccup): the same film look as the 404, a retry
 * that re-runs the page, and the ways on. Without this, Next shows its bare "Application error" screen: a dead end.
 */
import Link from "next/link";
import { useEffect, useState } from "react";

export default function Error({ retry }: { error: unknown; retry: () => void }) {
  const [busy, setBusy] = useState(false);
  useEffect(() => { document.documentElement.removeAttribute("data-nav"); }, []);
  return (
    <main className="mx-auto flex w-full max-w-[560px] flex-1 flex-col justify-center gap-5 px-6 py-24">
      <p className="f-deva">ग्रहण</p>
      <h1 className="f-title f-title--l">The stars <em>timed out</em>.</h1>
      <p className="f-cap" style={{ fontSize: 16 }}>Nothing you made is lost. Try again in a moment.</p>
      <div className="mt-4 flex flex-col gap-3">
        <button type="button" className="f-btn f-btn--solid" aria-busy={busy || undefined} disabled={busy}
          onClick={() => { setBusy(true); retry(); window.setTimeout(() => setBusy(false), 4000); }}>
          <span>{busy ? "Trying again…" : "Try again"}</span><span aria-hidden className="f-btn__glyph">↺</span>
        </button>
        <Link href="/me" className="f-btn f-btn--line">My profile <span aria-hidden>→</span></Link>
        <Link href="/" className="f-btn f-btn--line">Home <span aria-hidden>→</span></Link>
      </div>
    </main>
  );
}
