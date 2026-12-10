/** Shared shell for the info pages (/terms, /privacy, /refunds, /about, /how-we-calculate). Server component. */
import type { ReactNode } from "react";
import "./prose.css";

export function Prose({ kicker, title, lede, updated, children }: {
  kicker?: string; title: ReactNode; lede?: ReactNode; updated?: string; children: ReactNode;
}) {
  return (
    <main className="pz">
      <article className="pz__in">
        <header className="pz__head">
          {kicker && <p className="pz__kicker">{kicker}</p>}
          <h1 className="pz__h1">{title}</h1>
          {lede && <p className="pz__lede">{lede}</p>}
        </header>
        {children}
        {updated && <p className="pz__updated">Last updated: {updated}</p>}
      </article>
    </main>
  );
}

export function Sec({ id, title, children }: { id?: string; title: ReactNode; children: ReactNode }) {
  return (
    <section id={id} className="pz__sec">
      <h2 className="pz__h2">{title}</h2>
      {children}
    </section>
  );
}
