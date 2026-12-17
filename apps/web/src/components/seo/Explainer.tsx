import type { ReactNode } from "react";
import { faqLd, JsonLd, type Faq } from "./JsonLd";

/**
 * A plain-English "how this works" block with a short FAQ under a tool page (SEO / answer engines: the page says in
 * words what it does, and the FAQ structured data matches the visible questions). Server-rendered, below the tool.
 */
export function Explainer({ id, deva, title, children, faq }: { id: string; deva?: string; title: string; children: ReactNode; faq: Faq[] }) {
  return (
    <section className="seo-x" aria-labelledby={`${id}-t`}>
      {deva && <p className="hb-deva" lang="hi">{deva}</p>}
      <h2 id={`${id}-t`} className="seo-x-h">{title}</h2>
      <div className="seo-x-body">{children}</div>
      <h2 className="seo-x-h seo-x-h--faq">Questions</h2>
      <div className="hb-faq">
        {faq.map((f) => <details key={f.q}><summary>{f.q}</summary><div className="hb-faq-a">{f.a}</div></details>)}
      </div>
      <JsonLd data={faqLd(faq)} />
    </section>
  );
}
