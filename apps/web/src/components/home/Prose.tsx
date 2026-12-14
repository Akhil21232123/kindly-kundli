/**
 * Info pages (/terms, /privacy, /refunds, /about, /how-we-calculate), typeset like a technical document (design v3):
 * a document strip (DOC · kicker ……… REV. date), condensed H1, lede, then numbered sections. Section numbers and
 * titles sit in a mono margin column on desktop (§ 01 …), body text in a ≤ 68ch measure. An optional on-page
 * index (a <nav> child) becomes a sticky ruled list in the right margin on desktop. Server components.
 */
import type { ReactNode } from "react";
import "./prose.css";

export function Prose({ kicker, title, lede, updated, children }: {
  kicker?: string; title: ReactNode; lede?: ReactNode; updated?: string; children: ReactNode;
}) {
  return (
    <main className="pz">
      <article className="pz__doc">
        <header className="pz__head">
          <div className="pz__strip">
            <span>Doc · {kicker ?? "AstroApocalypse"}</span>
            <span>{updated ? `Rev. ${updated}` : "astroapocalypse.com"}</span>
          </div>
          <h1 className="pz__h1">{title}</h1>
          {lede && <p className="pz__lede">{lede}</p>}
        </header>
        <div className="pz__in">
          {children}
          {updated && <p className="pz__updated">Last updated: {updated}</p>}
        </div>
      </article>
    </main>
  );
}

export function Sec({ id, title, children }: { id?: string; title: ReactNode; children: ReactNode }) {
  return (
    <section id={id} className="pz__sec">
      <h2 className="pz__h2">{title}</h2>
      <div className="pz__body">{children}</div>
    </section>
  );
}

/** A numbered figure inside a section: FIG. n — caption (mono). */
export function Fig({ n, caption, children, className }: { n: string; caption: ReactNode; children: ReactNode; className?: string }) {
  return (
    <figure className={`pz__fig${className ? ` ${className}` : ""}`}>
      {children}
      <figcaption className="pz__figcap"><span>FIG. {n}</span><span>{caption}</span></figcaption>
    </figure>
  );
}
