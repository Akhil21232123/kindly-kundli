"use client";
/** Numerology intake + result (one page). The engine computes; the server words it from fixed lines. */
import { useRef, useState } from "react";
import { DateSegments } from "@/components/ds/DateSegments";
import { NextStep } from "@/components/ux/NextStep";
import { track } from "@/lib/analytics";
import "./numerology.css";

type Domain = "life" | "love" | "business";
type Words = { title: string; lead: string; lines: { k: string; v: string; note?: string }[] };
const DOMAINS: [Domain, string, string][] = [
  ["life", "Life", "Your path, your year ahead, lucky numbers"],
  ["love", "Love", "How you love and who you click with"],
  ["business", "Business", "Work style, best numbers, a name check"],
];
const EMPTY = { name: "", dob: "", pname: "", pdob: "", biz: "" };

export function NumerologyForm({ initial = "life" }: { initial?: Domain }) {
  const [domain, setDomain] = useState<Domain>(initial);
  const [f, setF] = useState(EMPTY);
  const [err, setErr] = useState<{ field?: string; msg: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [out, setOut] = useState<{ id: string; words: Words } | null>(null);
  const resultRef = useRef<HTMLElement>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (f.name.trim().length < 2) return setErr({ field: "name", msg: "Add your full name, as you use it." });
    if (!/[A-Za-z]/.test(f.name)) return setErr({ field: "name", msg: "Use English letters for the name." });
    if (!f.dob) return setErr({ field: "dob", msg: "Add your birth date." });
    setErr(null); setBusy(true);
    try {
      const r = await fetch("/api/numerology", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ domain, full_name: f.name, birth_date: f.dob, partner_name: f.pname, partner_date: f.pdob, business_name: f.biz }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { setErr({ field: j.field === "full_name" ? "name" : j.field, msg: j.error ?? "Something went wrong. Try again." }); return; }
      setOut(j);
      track("numerology_viewed", { domain }, j.id);
      requestAnimationFrame(() => resultRef.current?.focus());
    } catch {
      setErr({ msg: "No connection. Check your internet and try again." });
    } finally { setBusy(false); }
  }

  return (
    <>
      <form className="nm-form" onSubmit={submit} noValidate aria-busy={busy}>
        <fieldset className="nm-dom">
          <legend className="f-cap">What do you want to read?</legend>
          <div className="nm-dom-row" role="radiogroup" aria-label="Area">
            {DOMAINS.map(([v, l, sub]) => (
              <button key={v} type="button" role="radio" aria-checked={domain === v} className="nm-dom-o" onClick={() => { setDomain(v); setOut(null); }}>
                <b>{l}</b><span>{sub}</span>
              </button>
            ))}
          </div>
        </fieldset>
        <div className="f-field">
          <label className="f-cap" htmlFor="nm-name">Your full name</label>
          <input id="nm-name" className="f-input" value={f.name} maxLength={60} autoComplete="name" placeholder="e.g. Kabir Rao"
            onChange={(e) => setF({ ...f, name: e.target.value })} aria-invalid={err?.field === "name"} aria-describedby="nm-name-h" />
          <p id="nm-name-h" className="f-field__hint">The name you use every day. It is read letter by letter and never stored.</p>
          {err?.field === "name" && <p className="f-field__msg" role="alert">{err.msg}</p>}
        </div>
        <DateSegments value={f.dob} onChange={(dob) => setF({ ...f, dob })} mode="self" label="Your birth date" error={err?.field === "dob" || err?.field === "birth_date" ? err.msg : undefined} />
        <p className="f-cap nm-note">Numerology uses only your name and date. No birth time or city needed.</p>
        {domain === "love" && (
          <div className="nm-extra">
            <p className="f-cap">Optional: check them too</p>
            <div className="f-field">
              <label className="f-cap" htmlFor="nm-pname">Their name</label>
              <input id="nm-pname" className="f-input" value={f.pname} maxLength={60} autoComplete="off" placeholder="e.g. Riya Sharma" onChange={(e) => setF({ ...f, pname: e.target.value })} />
            </div>
            <DateSegments value={f.pdob} onChange={(pdob) => setF({ ...f, pdob })} mode="other" name="nm_partner" label="Their birth date" error={err?.field === "partner_date" ? err.msg : undefined} />
          </div>
        )}
        {domain === "business" && (
          <div className="nm-extra f-field">
            <label className="f-cap" htmlFor="nm-biz">Optional: a business or brand name to check</label>
            <input id="nm-biz" className="f-input" value={f.biz} maxLength={60} autoComplete="off" placeholder="e.g. Chai Point" onChange={(e) => setF({ ...f, biz: e.target.value })} />
          </div>
        )}
        {err && !err.field && <p className="f-field__msg" role="alert">{err.msg}</p>}
        <button type="submit" className="f-btn f-btn--solid f-btn--block" disabled={busy}>
          <span>{busy ? "Counting your numbers…" : "Read my numbers"}</span><span aria-hidden="true" className="f-btn__glyph">→</span>
        </button>
        <button type="button" className="f-reset" onClick={() => { setF(EMPTY); setOut(null); setErr(null); }}>Clear and start again</button>
      </form>

      {out && (
        <section ref={resultRef} tabIndex={-1} className="nm-out" aria-labelledby="nm-out-h">
          <p className="f-cap nm-out-k">Numerology · {out.words.title}</p>
          <h2 id="nm-out-h" className="nm-out-h">{out.words.lead}</h2>
          <dl className="nm-lines">
            {out.words.lines.map((l) => (
              <div key={l.k} className="nm-line">
                <dt>{l.k}</dt>
                <dd><b>{l.v}</b>{l.note && <span>{l.note}</span>}</dd>
              </div>
            ))}
          </dl>
          <p className="f-cap f-note ai-foot">Computed from the name and date you entered (Chaldean letter values, graha friendships). Numerology is a tradition, not a science: please don&apos;t base big decisions on it alone.</p>
          <NextStep from="numerology" reportId={out.id} />
        </section>
      )}
    </>
  );
}
