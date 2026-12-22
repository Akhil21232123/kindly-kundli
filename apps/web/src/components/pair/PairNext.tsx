"use client";
/** Under a match: the ways on (another match, your year ahead, today's Kalesh, everything you made). No dead end. */
import Link from "next/link";
import { useEffect, useState } from "react";
import { Caption } from "@/components/film";

type Sky = { id: string; nick: string; yearId: string | null };

export function PairNext({ checkId }: { checkId: string }) {
  const [d, setD] = useState<{ skies: Sky[]; mine: string | null } | null>(null);
  useEffect(() => {
    let on = true;
    fetch(`/api/me/skies?check=${encodeURIComponent(checkId)}`, { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then((j) => on && setD(j)).catch(() => {});
    return () => { on = false; };
  }, [checkId]);
  const me = d?.mine ? d.skies.find((s) => s.id === d.mine) ?? { id: d.mine, nick: "", yearId: null } : null;
  const rows: [string, string, string][] = me ? [
    [`/id/${me.id}/add`, "Match with someone else", "New person or relationship"],
    [me.yearId ? `/forecast/${me.yearId}` : `/forecast/new?c=${me.id}`, "Your year ahead", "Month by month"],
    ["/daily", "Daily Kalesh", "Today's meter"],
    ["/me", "My profile", "Everything you made"],
  ] : [
    ["/?start=1", "Make my own kundli", "Try now"],
    ["/check", "Kundli milan for me", "Two skies, one receipt"],
    ["/daily", "Daily Kalesh", "Today's meter"],
  ];
  return (
    <nav className="pr-next" aria-label="What next">
      <Caption>What next</Caption>
      {rows.map(([href, t, s]) => <Link key={href} href={href} className="me-row"><b>{t}</b><span>{s} →</span></Link>)}
    </nav>
  );
}
