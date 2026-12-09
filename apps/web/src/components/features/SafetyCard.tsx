import { HELPLINES, type CrisisKind } from "@/lib/features/safety";

const COPY: Record<CrisisKind, { title: string; body: string }> = {
  self_harm: {
    title: "We're really glad you told us.",
    body: "This sounds heavy, and it deserves a real person, not an astrology app. You don't have to handle it alone. Talking to someone trained can help, and it's free and confidential.",
  },
  violence: {
    title: "This sounds serious, and you deserve to be safe.",
    body: "Nobody should hurt, threaten or scare you, and it's not something the stars can explain away. If you can, talk to someone you trust or a trained counsellor. If you're in danger right now, call 112.",
  },
  monitoring: {
    title: "We can't help with tracking or checking someone's phone.",
    body: "Monitoring someone without their consent can hurt them and can be illegal. If you're feeling anxious or unsure about this relationship, talking it through with someone can really help. And if you're the one being followed or tracked, please reach out for support.",
  },
};

/** Calm, no jokes, no charge. Shown instead of a decode when the context suggests risk. */
export default function SafetyCard({ kind, onBack }: { kind: CrisisKind; onBack?: () => void }) {
  const c = COPY[kind];
  return (
    <div className="card space-y-4 border-haldi/40 p-5" role="alert">
      <div className="font-display text-xl font-extrabold">{c.title}</div>
      <p className="text-sm leading-relaxed text-cream/85">{c.body}</p>
      <ul className="space-y-2">
        {HELPLINES.map((h) => (
          <li key={h.number}>
            <a href={`tel:${h.number}`} className="flex items-center justify-between rounded-2xl bg-white/10 px-4 py-3">
              <span><span className="font-semibold">{h.name}</span><br /><span className="text-xs text-cream/65">{h.note}</span></span>
              <span className="font-display text-2xl font-extrabold text-haldi">{h.number}</span>
            </a>
          </li>
        ))}
      </ul>
      <p className="text-xs text-cream/60">Nothing was charged and nothing you typed was saved.</p>
      {onBack && <button className="w-full rounded-full border border-white/20 px-4 py-3 text-sm font-semibold" onClick={onBack}>Go back</button>}
    </div>
  );
}
