"use client";
/** Four quick questions before the 2027 reading. Answers choose emphasis only; the maths never changes. */
import { useLiveForm } from "@/lib/live-form";
import { CosmicLoader } from "@/components/loader/CosmicLoader";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { warm } from "@/lib/warm-client";
import { postJSON } from "@/lib/net";
import { Btn, Caption, Title } from "@/components/film";

type Q = { key: "focus" | "status" | "life" | "lesson"; q: string; sub: string; options: [string, string][]; optional?: boolean };
const QS: Q[] = [
  { key: "focus", q: "What do you want most from 2027?", sub: "We'll read the year through this lens.", options: [["love", "Love"], ["career", "Career / studies"], ["self", "Working on myself"], ["peace", "Peace of mind"], ["people", "Friends & family"]] },
  { key: "status", q: "Where are you in life right now?", sub: "So the advice fits your days.", options: [["student", "Student"], ["working", "Working"], ["figuring", "Figuring it out"]] },
  { key: "life", q: "Relationship status?", sub: "Optional. Only used to word the love months.", options: [["single", "Single"], ["situationship", "Situationship"], ["committed", "Committed"], ["complicated", "It's complicated"], ["skip", "Skip"]], optional: true },
  { key: "lesson", q: "What did 2026 teach you most?", sub: "We'll carry it into the year.", options: [["patience", "Patience"], ["letting_go", "Letting go"], ["saying_no", "Saying no"], ["trusting_me", "Trusting myself"], ["showing_up", "Showing up"]] },
];

export function YearQuestions({ cosmicId, nick, person }: { cosmicId: string; nick: string; person?: ReactNode }) {
  const router = useRouter();
  useEffect(() => warm("/api/year"), []);
  const [i, setI] = useState(0);
  const [a, setA] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const alive = useLiveForm(() => setBusy(false));
  const [err, setErr] = useState<string | null>(null);
  const q = QS[i];

  async function pick(v: string) {
    const next = { ...a, [q.key]: v };
    setA(next);
    if (i < QS.length - 1) { setI(i + 1); return; }
    setBusy(true); setErr(null);
    const answers = Object.fromEntries(Object.entries(next).filter(([, x]) => x));
    const r = await postJSON<{ id: string }>("/api/year", { cosmic_id: cosmicId, answers });
    if (!r.ok) { setErr(r.error); setBusy(false); return; }
    if (alive.current) router.push(`/2027/${r.data.id}`); else setBusy(false);
  }

  return (
    <div className="yq">
      <div className="yq-head">
        {person ? <div className="yq-who">{person}<Caption>{i + 1} / {QS.length}</Caption></div> : <Caption tone="bright">{nick}&apos;s 2027 · {i + 1} / {QS.length}</Caption>}
        <div className="yq-bar" aria-hidden="true">{QS.map((_, k) => <span key={k} data-on={k <= i || undefined} />)}</div>
      </div>
      <div key={i} className="yq-body f-in">
        <Title size="l" as="h1">{q.q}</Title>
        <p className="yq-sub">{q.sub}</p>
        <div className="yq-opts" role="group" aria-label={q.q}>
          {q.options.map(([v, label]) => (
            <Btn key={v} variant={a[q.key] === v ? "solid" : "line"} block glyph="→" disabled={busy} onClick={() => pick(v)}>{label}</Btn>
          ))}
        </div>
        {i > 0 && !busy && <Btn variant="text" onClick={() => setI(i - 1)}>← Back</Btn>}
        {busy && <CosmicLoader kind="year" />}
        {err && <p className="hf-error" role="alert">{err}</p>}
      </div>
    </div>
  );
}
