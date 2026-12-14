import Link from "next/link";
import { FEATURES } from "./features";

/** Other products as a ruled list (design v3: no icon-card grids). */
export default function FeatureGrid({ skip }: { skip?: string }) {
  const list = FEATURES.filter((f) => f.href !== skip);
  return (
    <ul className="border-t border-[var(--ink)]">
      {list.map((f, i) => (
        <li key={f.href} className="border-b border-[var(--rule)]">
          <Link href={f.href} className="grid min-h-14 grid-cols-[40px_1fr_auto] items-center gap-3 py-3">
            <span className="t-label" style={{ color: "var(--ink-3)" }}>{String(i + 1).padStart(2, "0")}</span>
            <span><span className="t-body-strong block">{f.title}</span><span className="t-micro" style={{ color: "var(--ink-3)" }}>{f.blurb}</span></span>
            <span className="t-data whitespace-nowrap">{f.tag} →</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
