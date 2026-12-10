import { Icon } from "@/components/ds/Icon";
import { FEATURES } from "./features";

export default function FeatureGrid({ skip }: { skip?: string }) {
  const list = FEATURES.filter((f) => f.href !== skip);
  return (
    <ul className="grid grid-cols-2 gap-3">
      {list.map((f, i) => (
        <li key={f.href} className={i === list.length - 1 && list.length % 2 ? "col-span-2" : ""}>
          <a href={f.href} className="card flex h-full flex-col gap-1 p-4 transition hover:bg-white/10 active:scale-[.98]">
            <Icon name={f.icon} size={24} className="text-haldi" />
            <span className="font-display text-base font-extrabold leading-tight">{f.title}</span>
            <span className="text-xs leading-snug text-cream/65">{f.blurb}</span>
            <span className="mt-auto pt-2 text-[11px] font-bold uppercase tracking-wider text-haldi">{f.tag} →</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
