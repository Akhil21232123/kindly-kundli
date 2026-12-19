import type { ReactNode } from "react";
import { Fold } from "@/components/ux/ReadMore";
import { faqLd, JsonLd, type Faq } from "./JsonLd";

/**
 * A plain-English "how this works" block with a short FAQ under a tool page (SEO / answer engines: the page says in
 * words what it does, and the FAQ structured data matches the visible questions). Server-rendered, below the tool.
 * Folded by default (owner, 19 Dec: pages were walls of text); the words stay in the page for search engines.
 */
export function Explainer({ id, title, children, faq }: { id: string; deva?: string; title: string; children: ReactNode; faq: Faq[] }) {
  return (
    <section className="seo-x" aria-label={title}>
      <Fold id={`${id}-how`} title={title}><div className="seo-x-body">{children}</div></Fold>
      <h2 className="seo-x-h seo-x-h--faq">Questions</h2>
      <div className="hb-faq">
        {faq.map((f) => <details key={f.q}><summary>{f.q}</summary><div className="hb-faq-a">{f.a}</div></details>)}
      </div>
      <JsonLd data={faqLd(faq)} />
    </section>
  );
}
