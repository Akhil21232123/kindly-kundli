"use client";

import { useEffect, useState } from "react";
import { track } from "./track";

export default function Stats() {
  const [n, setN] = useState<number | null>(null);
  useEffect(() => {
    track("landing_view");
    fetch("/api/stats").then((r) => r.json()).then((j) => setN(j.scans)).catch(() => {});
  }, []);
  if (n === null || n < 100) return null; // only real numbers, only once they mean something
  return <p className="text-sm text-cream/70"><span className="font-bold text-haldi">{n.toLocaleString("en-IN")}</span> kundlis checked so far</p>;
}
