/**
 * Calm, no jokes, no charge. Shown instead of a decode when the context suggests risk.
 * Copy is unchanged from the previous SafetyCard; helplines come from lib/features/safety.ts.
 */
import { Button } from "@/components/ds";
import { Notice, Panel } from "./ui";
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
    <Panel label="Support · free and confidential" id="Nothing charged" role="alert" data-safety={kind}>
      <h2 className="x-h2">{c.title}</h2>
      <p className="x-body x-2">{c.body}</p>
      <div>
        {HELPLINES.map((h) => (
          <a key={h.number} href={`tel:${h.number}`} className="x-tel">
            <span>
              <span className="block font-semibold">{h.name}</span>
              <span className="x-micro">{h.note}</span>
            </span>
            <span className="x-tel__n">{h.number}</span>
          </a>
        ))}
      </div>
      <Notice>Nothing was charged and nothing you typed was saved.</Notice>
      {onBack && <Button variant="secondary" block iconLeft="arrow-left" onClick={onBack}>Go back</Button>}
    </Panel>
  );
}
