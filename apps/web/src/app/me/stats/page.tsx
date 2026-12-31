/** Owner-only numbers (31 Dec): visitors, readings made, checkouts, payments, sources. 404 for everyone else. */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Prose, Sec } from "@/components/home/Prose";
import { getServerUser } from "@/lib/auth-server";
import { isComp } from "@/lib/comp";
import { PRODUCTS } from "@/lib/products";
import { days, devices, funnel, madeByKind, recentOrders, revenueByProduct, sources, summary, topPages } from "@/lib/stats";
import "./stats.css";

export const metadata: Metadata = { title: "Numbers", robots: { index: false, follow: false } };

export default function Page() {
  return <Suspense fallback={<p className="st-wait">Counting…</p>}><Stats /></Suspense>;
}

const KIND: Record<string, string> = {
  id_created: "Kundli (home form)", check_created: "Match check", pair_created: "Match by link", year_created: "Year ahead",
  numerology_created: "Numerology", ask_created: "Ask one question", decide_created: "Big Decisions",
};
const label = (p: string) => (PRODUCTS as Record<string, { label: string }>)[p]?.label ?? p;
const inr = (x: number) => `₹${x.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
const int = (x: number) => x.toLocaleString("en-IN");
const pct = (a: number, b: number) => (b && a <= b ? `${Math.round((a / b) * 1000) / 10}%` : "–");

async function Stats() {
  await connection();
  const user = await getServerUser();
  if (!user || !isComp(user)) notFound();
  const [s, d, f, mk, tp, src, dev, rp, ro] = await Promise.all([
    summary(), days(14), funnel(), madeByKind(), topPages(), sources(), devices(), revenueByProduct(), recentOrders(),
  ]);
  const cards: [string, { today: number; d7: number; d30: number }, (x: number) => string][] = [
    ["Visitors", s.visitors, int], ["Page views", s.views, int], ["Readings made", s.made, int],
    ["Checkouts opened", s.checkouts, int], ["Payments", s.paid, int], ["Revenue", s.revenue, inr],
  ];
  return (
    <Prose kicker="Owner only" title="Numbers" lede="Live from the database, India time. Visitors are distinct browsers. Revenue is real Razorpay payments only; your free owner unlocks are not counted.">
      <div className="st-cards">
        {cards.map(([t, w, fmt]) => (
          <div key={t} className="st-card">
            <p className="st-k">{t}</p>
            <p className="st-v">{fmt(w.today)}<span> today</span></p>
            <p className="st-s">{fmt(w.d7)} in 7 days · {fmt(w.d30)} in 30</p>
          </div>
        ))}
      </div>
      {s.comps > 0 && <p className="st-note">Owner unlocks in 30 days: {s.comps} (not revenue).</p>}

      <Sec title="Funnel, last 7 days">
        <table className="pz__table">
          <tbody>
            <tr><td>Visited</td><td className="pz__num">{int(f.visited)}</td><td /></tr>
            <tr><td>Made a reading</td><td className="pz__num">{int(f.made)}</td><td>{pct(f.made, f.visited)} of visitors</td></tr>
            <tr><td>Opened checkout</td><td className="pz__num">{int(f.checkout)}</td><td>{pct(f.checkout, f.made)} of makers</td></tr>
            <tr><td>Paid</td><td className="pz__num">{int(f.paid)}</td><td>{pct(f.paid, f.checkout)} of checkouts</td></tr>
          </tbody>
        </table>
      </Sec>

      <Sec title="Day by day">
        <div className="st-scroll">
          <table className="pz__table st-tight">
            <thead><tr><th>Day</th><th>Visitors</th><th>Views</th><th>Made</th><th>Checkout</th><th>Paid</th><th>₹</th></tr></thead>
            <tbody>{d.map((r) => (
              <tr key={r.day}><td>{r.day}</td><td>{int(r.visitors)}</td><td>{int(r.views)}</td><td>{int(r.made)}</td><td>{int(r.checkouts)}</td><td>{int(r.paid)}</td><td>{inr(r.revenue)}</td></tr>
            ))}</tbody>
          </table>
        </div>
      </Sec>

      <Sec title="Readings made, last 7 days">
        <Rows rows={mk.map((r) => [KIND[r.name] ?? r.name, int(r.n)])} empty="No readings yet." />
      </Sec>

      <Sec title="Revenue by product, last 30 days">
        <Rows rows={rp.map((r) => [`${label(r.product)} (${r.n})`, inr(r.revenue)])} empty="No payments yet." />
      </Sec>

      <Sec title="Where visits came from, last 7 days">
        <Rows rows={src.map((r) => [r.src, int(r.visits)])} empty="No visits yet." />
        <p className="st-note">Add <code>?utm_source=instagram</code> (or any name) to links you post, and they show here by name.</p>
      </Sec>

      <Sec title="Phone or computer, last 7 days">
        <Rows rows={dev.map((r) => [r.d === "mobile" ? "Phone" : r.d === "desktop" ? "Computer" : r.d, int(r.visits)])} empty="No visits yet." />
      </Sec>

      <Sec title="Top pages, last 7 days">
        <div className="st-scroll">
          <table className="pz__table st-tight">
            <thead><tr><th>Page</th><th>Views</th><th>Visitors</th></tr></thead>
            <tbody>{tp.map((r) => <tr key={r.route}><td>{r.route}</td><td>{int(r.views)}</td><td>{int(r.visitors)}</td></tr>)}</tbody>
          </table>
        </div>
      </Sec>

      <Sec title="Latest orders">
        <p className="st-note">&ldquo;created&rdquo; means the payment window opened and nobody paid (closed, or UPI not finished).</p>
        <div className="st-scroll">
          <table className="pz__table st-tight">
            <thead><tr><th>When</th><th>Product</th><th>₹</th><th>Status</th></tr></thead>
            <tbody>{ro.map((r, i) => <tr key={i}><td>{r.at}</td><td>{label(r.product)}</td><td>{inr(r.amount)}</td><td className={`st-${r.status}`}>{r.status}</td></tr>)}</tbody>
          </table>
        </div>
      </Sec>
    </Prose>
  );
}

function Rows({ rows, empty }: { rows: [string, string][]; empty: string }) {
  if (!rows.length) return <p>{empty}</p>;
  return <table className="pz__table"><tbody>{rows.map(([a, b]) => <tr key={a}><td>{a}</td><td className="pz__num">{b}</td></tr>)}</tbody></table>;
}
