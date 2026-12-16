/**
 * The group's compatibility web: everyone on a circle, a line for every pair, coloured by the strongest sign-based
 * contact between the two charts (lib/group.ts). No scores, no koota marks, no birth data.
 */
import type { GroupView, Tone } from "@/lib/group";
import "./growth.css";

export const TONE: Record<Tone, { label: string; color: string; dash?: string }> = {
  spark: { label: "Instant click", color: "var(--pink-500)" },
  steady: { label: "Steady support", color: "var(--amber-400)" },
  friction: { label: "Sparks fly (both ways)", color: "var(--error-400)", dash: "6 5" },
  quiet: { label: "Easy, low-key", color: "var(--border-strong)", dash: "2 6" },
};

export function GroupWeb({ v }: { v: GroupView }) {
  const n = v.members.length, S = 400, c = S / 2, r = n <= 2 ? 110 : 140;
  const pos = v.members.map((_, i) => {
    const t = -Math.PI / 2 + (2 * Math.PI * i) / Math.max(n, 1);
    return [c + r * Math.cos(t), c + r * Math.sin(t)] as const;
  });
  const tones = new Set(v.edges.map((e) => e.edge.tone));
  return (
    <figure style={{ margin: 0 }}>
      <svg className="gp-web" viewBox={`0 0 ${S} ${S}`} role="img" aria-label={`Compatibility web for ${n} people`}>
        <circle cx={c} cy={c} r={r} fill="none" stroke="var(--border-subtle)" />
        {v.edges.map((e) => {
          const [x1, y1] = pos[e.a], [x2, y2] = pos[e.b], t = TONE[e.edge.tone];
          return <line key={`${e.a}-${e.b}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={t.color} strokeWidth={e.edge.tone === "quiet" ? 1.5 : 2.5} strokeDasharray={t.dash} strokeLinecap="round" opacity={0.9} />;
        })}
        {v.members.map((m, i) => {
          const [x, y] = pos[i], mine = v.me === i;
          return (
            <g key={i}>
              <circle cx={x} cy={y} r={mine ? 9 : 7} fill={mine ? "var(--amber-400)" : "var(--text-primary)"} />
              <text x={x} y={y + (y < c ? -16 : 26)} textAnchor="middle" fill="var(--text-primary)" fontSize="15" fontWeight={600}>{m.nick}</text>
            </g>
          );
        })}
      </svg>
      {tones.size > 0 && (
        <figcaption className="gp-key">
          {[...tones].map((t) => <span key={t}><i style={{ background: TONE[t].color }} />{TONE[t].label}</span>)}
        </figcaption>
      )}
    </figure>
  );
}
