"use client";
/** Numerology intake + result (one page). The engine computes; the server words it from fixed lines. */
import { useEffect, useRef, useState } from "react";
import { DateSegments } from "@/components/ds/DateSegments";
import { NextStep } from "@/components/ux/NextStep";
import { track } from "@/lib/analytics";
import { PRICE_TEXT } from "@/lib/pricing";
import { LockedSealButton, LockIcon, SealDivider } from "@/components/pay/LockedSeal";
import { YearPay } from "@/components/year/YearPay";
import "./numerology.css";

type Domain = "life" | "love" | "business";
type Line = { k: string; v: string; note?: string };
type Words = { title: string; lead: string; lines: Line[] };
type Deep = { grid: { number: number; count: number }[][]; sections: { h: string; lines: Line[] }[] };
type Out = { id: string; words: Words; paid?: boolean; deep?: Deep; teaser?: { lead: string; marks: string[] } | null };
const SEALS = [
  { key: "lo_shu", chip: "Lo Shu grid", h: "Your Lo Shu grid", p: "Your birth-date grid: missing and repeated numbers, and your strong and empty planes." },
  { key: "pinnacles", chip: "Pinnacles", h: "Your four pinnacles", p: "The four big stretches of your life, with the ages each one runs." },
  { key: "remedies", chip: "Remedies", h: "Remedies for your grahas", p: "The day, colours and mantra for your Mulank and Bhagyank grahas." },
];
const DOMAINS: [Domain, string, string][] = [
  ["life", "Life", "Your path, your year ahead, lucky numbers"],
  ["love", "Love", "How you love and who you click with"],
  ["business", "Business", "Work style, best numbers, a name check"],
];
const EMPTY = { name: "", dob: "", pname: "", pdob: "", biz: "" };
const OPEN_KEY = "aa_num_open";

export function NumerologyForm({ initial = "life" }: { initial?: Domain }) {
  const [domain, setDomain] = useState<Domain>(initial);
  const [f, setF] = useState(EMPTY);
  const [err, setErr] = useState<{ field?: string; msg: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [out, setOut] = useState<Out | null>(null);
  const resultRef = useRef<HTMLElement>(null);
  // the open reading's id (this tab only, no name or date): paying asks for sign-up first, which leaves the page
  useEffect(() => {
    let id: string | null = null;
    try { id = sessionStorage.getItem(OPEN_KEY); } catch { /* private mode */ }
    if (!id) return;
    fetch(`/api/numerology/${id}`, { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then((j) => { if (j?.words) setOut(j); }).catch(() => {});
  }, []);
  useEffect(() => { try { if (out) sessionStorage.setItem(OPEN_KEY, out.id); else sessionStorage.removeItem(OPEN_KEY); } catch { /* private mode */ } }, [out]);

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
          {out.deep ? <DeepView d={out.deep} /> : <Sealed out={out} onPaid={async () => {
            const r = await fetch(`/api/numerology/${out.id}`, { cache: "no-store" });
            const j = await r.json().catch(() => ({}));
            if (r.ok && j.deep) setOut({ ...out, paid: true, deep: j.deep });
          }} />}
          <p className="f-cap f-note ai-foot">Computed from the name and date you entered (Chaldean letter values, graha friendships). Numerology is a tradition, not a science: please don&apos;t base big decisions on it alone.</p>
          <NextStep from="numerology" reportId={out.id} />
        </section>
      )}
    </>
  );
}

/** Free view: a bold hook from real counts, then the three sealed parts as buttons, then the Numerology-in-detail unlock. */
function Sealed({ out, onPaid }: { out: Out; onPaid: () => Promise<void> }) {
  const price = PRICE_TEXT.numerology;
  return (
    <div className="nm-sealed">
      {out.teaser && <>
        <p className="hook-lead">{out.teaser.lead}</p>
        <p>{out.teaser.marks.map((m) => <span key={m} className="hook-mark">{m}</span>)}</p>
      </>}
      <SealDivider>Numerology in detail is sealed</SealDivider>
      <div className="seal-tiles">
        {SEALS.map((x) => (
          <LockedSealButton key={x.key} module="numerology" sku="numerology_detail" section={x.key} price={price} className="seal-tile" label={`Unlock ${x.h} for ${price}`}>
            <span className="seal-tile__h"><span>{x.h}</span><LockIcon /></span>
            <span className="seal-tile__p">{x.p}</span>
            <span className="seal-tile__cta">Open for {price}</span>
          </LockedSealButton>
        ))}
      </div>
      <div id="unlock" className="nm-unlock">
        <YearPay product="numerology_detail" targetId={out.id} price={price} title="Numerology in detail" description="Numerology in detail"
          cta="Open my numbers in detail" seals={SEALS.map((x) => x.chip)} sealsLabel="Sealed until you unlock: numerology in detail"
          note="Your numbers are being opened in detail." perks={SEALS.map((x) => `${x.h}: ${x.p.charAt(0).toLowerCase()}${x.p.slice(1)}`)} onPaid={onPaid} />
      </div>
    </div>
  );
}

function DeepView({ d }: { d: Deep }) {
  return (
    <div className="nm-deep">
      <div className="nm-grid" role="table" aria-label="Your Lo Shu grid: how many times each number appears">
        {d.grid.map((row, i) => (
          <div role="row" key={i} className="nm-grid__r">
            {row.map((c) => (
              <span role="cell" key={c.number} className="nm-grid__c" data-n={c.count}>
                {c.count ? String(c.number).repeat(Math.min(c.count, 4)) : <em aria-label={`${c.number} missing`}>·</em>}
              </span>
            ))}
          </div>
        ))}
      </div>
      {d.sections.map((s) => (
        <section key={s.h} className="nm-deep__s" aria-label={s.h}>
          <h3 className="nm-deep__h">{s.h}</h3>
          <dl className="nm-lines">
            {s.lines.map((l, i) => (
              <div key={l.k + i} className="nm-line"><dt>{l.k}</dt><dd><b>{l.v}</b>{l.note && <span>{l.note}</span>}</dd></div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}
