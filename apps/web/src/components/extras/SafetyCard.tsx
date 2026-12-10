/**
 * Calm, no jokes, no charge, no mascot. Shown instead of a decode when the context suggests risk.
 * Copy is unchanged from the previous SafetyCard; helplines come from lib/features/safety.ts.
 */
import { Button, Card, Icon } from "@/components/ds";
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

export function SafetyCard({ kind, onBack }: { kind: CrisisKind; onBack?: () => void }) {
  const c = COPY[kind];
  return (
    <Card elevation={3} role="alert" className="space-y-5" data-safety={kind}>
      <div className="flex items-start gap-3">
        <Icon name="lifebuoy" size={28} className="mt-1 shrink-0 text-info-400" />
        <h2 className="t-h3">{c.title}</h2>
      </div>
      <p className="t-body text-secondary">{c.body}</p>
      <ul className="space-y-3">
        {HELPLINES.map((h) => (
          <li key={h.number}>
            <a href={`tel:${h.number}`} className="flex min-h-16 items-center justify-between gap-4 rounded-sm border border-border-default bg-surface-3 px-4 py-3 transition-colors hover:border-info-400">
              <span>
                <span className="t-body-strong block">{h.name}</span>
                <span className="t-micro text-muted">{h.note}</span>
              </span>
              <span className="t-mono shrink-0 text-2xl font-bold text-primary">{h.number}</span>
            </a>
          </li>
        ))}
      </ul>
      <p className="t-micro text-muted">Nothing was charged and nothing you typed was saved.</p>
      {onBack && <Button variant="secondary" block iconLeft="arrow-left" onClick={onBack}>Go back</Button>}
    </Card>
  );
}
