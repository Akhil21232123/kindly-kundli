"use client";
/**
 * S6 FAQ (PRD 01 §3.7): max 5, one open at a time; "Is this real astrology?" opens by default only when the visitor
 * arrived with utm_content=real. D8 (PRD 02 §3.9): two columns of 5, one open per column.
 */
import { useEffect, useState } from "react";
import { Accordion } from "@/components/ds";
import { FAQ_MAIN, FAQ_MORE } from "./data";

const items = (list: { id: string; q: string; a: string }[]) => list.map((f) => ({ id: f.id, title: f.q, content: <p>{f.a}</p> }));

export function Faq() {
  const [real, setReal] = useState(false);
  useEffect(() => {
    // read after mount so the prerendered shell stays static
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (new URLSearchParams(window.location.search).get("utm_content") === "real") setReal(true);
  }, []);
  return (
    <>
      <div className="ds-only-mobile">
        <Accordion key={real ? "r" : "n"} items={items(FAQ_MAIN)} defaultOpen={real ? "real" : null} />
      </div>
      <div className="ds-only-desktop hm-faq2">
        <Accordion key={real ? "r" : "n"} items={items(FAQ_MAIN)} defaultOpen={real ? "real" : null} />
        <Accordion items={items(FAQ_MORE)} />
      </div>
    </>
  );
}
