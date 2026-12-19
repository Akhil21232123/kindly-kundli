/**
 * "Read more" for long readings (owner, 19 Dec: the reports were walls of text). Native <details>, so it works without
 * JS, is keyboard and screen-reader friendly, and the text stays in the page for search engines.
 */
import type { ReactNode } from "react";

export function ReadMore({ children, label = "Read more", less = "Show less", className }: { children: ReactNode; label?: string; less?: string; className?: string }) {
  return (
    <details className={"rm" + (className ? " " + className : "")}>
      <summary><span className="rm-more">{label}</span><span className="rm-less">{less}</span><svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5l3 3 3-3" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg></summary>
      <div className="rm-body">{children}</div>
    </details>
  );
}

/** A whole section folded behind its own title (for secondary parts of a report). */
export function Fold({ title, hint, children, open, id }: { title: ReactNode; hint?: ReactNode; children: ReactNode; open?: boolean; id?: string }) {
  return (
    <details className="fold" open={open} id={id}>
      <summary><span className="fold-t">{title}</span>{hint && <span className="fold-h">{hint}</span>}<svg width="14" height="14" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5l3 3 3-3" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg></summary>
      <div className="fold-body">{children}</div>
    </details>
  );
}

/** First sentence of a paragraph and the rest (for a short teaser + "Read more"). */
export function splitFirst(s: string | null | undefined): [string, string] {
  const t = (s ?? "").trim();
  const m = t.match(/^(.{40,260}?[.!?])\s+(?=[A-Z0-9"“(])/);
  return m ? [m[1], t.slice(m[0].length)] : [t, ""];
}
