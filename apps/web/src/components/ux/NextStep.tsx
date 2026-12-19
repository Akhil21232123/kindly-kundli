"use client";
/**
 * Contextual "what next" card after a reading is done (owner, 19 Dec). Honest and quiet:
 * - shown once per report (localStorage `xsell:<report id>`), never again after "Not now";
 * - capped at 3 cards a day on this device across all reports;
 * - events carry the report id; the server binds them to this device's profile (anon cookie), never a name.
 * Prices come from the server-side tables; the card only links to the product page, it never charges.
 */
import Link from "next/link";
import { useEffect, useState } from "react";
import { track } from "@/lib/analytics";

export type From = "chart" | "ask" | "forecast" | "numerology" | "match" | "daily" | "decide";
type Step = { href: string; title: string; body: string; cta: string };
const STEPS: Record<From, Step> = {
  chart: { href: "/ask", title: "Got one question on your mind?", body: "Ask Astro answers it from this chart: which graha, which house, which dasha, in plain words.", cta: "Ask Astro" },
  ask: { href: "/decide", title: "Facing a bigger choice?", body: "The Big Decisions report reads career, studies, relationships, money and moves over the next 24 months.", cta: "See the Big Decisions report" },
  forecast: { href: "/decide", title: "Turn the year into decisions", body: "The Big Decisions report goes deeper: job or business, here or abroad, and your best months to act.", cta: "See the Big Decisions report" },
  numerology: { href: "/ask", title: "Want the chart behind the numbers?", body: "Numbers come from your name and date. Your kundli adds the time and place. Ask one question from it.", cta: "Ask Astro" },
  match: { href: "/forecast", title: "What is the year ahead like for you two?", body: "Read your own year ahead from your chart, month by month. The first part is free.", cta: "Read my year ahead" },
  daily: { href: "/ask", title: "Something specific about today?", body: "Ask Astro answers one question from your chart and today's sky.", cta: "Ask Astro" },
  decide: { href: "/numerology", title: "Naming something new?", body: "Numerology checks how a business or brand name sits with your birth numbers. Free.", cta: "Try Numerology" },
};
const CAP = 3;
const dayKey = () => new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10);

export function NextStep({ from, reportId }: { from: From; reportId: string }) {
  const [show, setShow] = useState(false);
  const s = STEPS[from];
  useEffect(() => {
    try {
      const k = "xsell:" + reportId;
      const seen = localStorage.getItem(k);
      if (seen === "dismissed" || seen === "clicked") return;
      if (seen !== "shown") {
        const raw = JSON.parse(localStorage.getItem("xsell:day") || "{}") as { d?: string; n?: number };
        const n = raw.d === dayKey() ? raw.n ?? 0 : 0;
        if (n >= CAP) return;
        localStorage.setItem("xsell:day", JSON.stringify({ d: dayKey(), n: n + 1 }));
        localStorage.setItem(k, "shown");
        track("xsell_shown", { from, to: s.href }, reportId);
      }
      setShow(true);
    } catch { /* storage blocked: show nothing rather than nag */ }
  }, [from, reportId, s.href]);
  if (!show) return null;
  const mark = (v: "dismissed" | "clicked") => { try { localStorage.setItem("xsell:" + reportId, v); } catch { /* ignore */ } };
  return (
    <aside className="nx" aria-label="A suggested next step">
      <p className="nx-k f-cap">Next step</p>
      <p className="nx-t">{s.title}</p>
      <p className="nx-b">{s.body}</p>
      <div className="nx-row">
        <Link href={s.href} className="f-btn f-btn--line" onClick={() => { mark("clicked"); track("xsell_clicked", { from, to: s.href }, reportId); }}>
          <span>{s.cta}</span><span aria-hidden="true" className="f-btn__glyph">→</span>
        </Link>
        <button type="button" className="nx-x" onClick={() => { mark("dismissed"); setShow(false); track("xsell_dismissed", { from }, reportId); }}>Not now</button>
      </div>
    </aside>
  );
}
