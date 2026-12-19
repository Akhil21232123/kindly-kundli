"use client";
/**
 * Ask one question, step by step: whose sky (chip, changeable) → topic → the question (with examples and the guard's
 * polite reframe at once) → the engine computes → /ask/<id> (free teaser + pay). Nothing is computed before the
 * person taps "Read my chart".
 */
import "./ask.css";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { BirthForm } from "@/components/cosmic/BirthForm";
import { PersonList, type PersonItem } from "@/components/cosmic/PersonSwitch";
import { Btn, Caption, Title } from "@/components/film";
import { CosmicLoader } from "@/components/loader/CosmicLoader";
import { startNav } from "@/components/ux/NavProgress";
import { checkQuestion, QUESTION_MAX, TOPICS, isTopic } from "@/lib/ask/topics";
import type { TopicKey } from "@/lib/ask/types";
import { postJSON } from "@/lib/net";
import { useLiveForm } from "@/lib/live-form";

export function AskFlow({ cosmicId, person, initialTopic }: { cosmicId: string; person: ReactNode; initialTopic?: string }) {
  const router = useRouter();
  const [topic, setTopic] = useState<TopicKey | null>(initialTopic && isTopic(initialTopic) ? initialTopic : null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [guard, setGuard] = useState<{ reason: string; reframe: string; help?: string } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const alive = useLiveForm(() => setBusy(false));
  const t = TOPICS.find((x) => x.key === topic);
  useEffect(() => { if (topic) document.getElementById("ask-q")?.focus({ preventScroll: true }); }, [topic]);

  async function submit() {
    const c = checkQuestion(text);
    if (!c.ok) { setGuard(c); return; }
    setGuard(null); setErr(null); setBusy(true);
    const r = await postJSON<{ id: string }>("/api/ask", { cosmic_id: cosmicId, topic, question: c.text });
    if (!r.ok) {
      if (r.status === 422 && typeof r.data.reframe === "string") setGuard({ reason: r.error, reframe: r.data.reframe, help: (r.data.help as string) || undefined });
      else setErr(r.error);
      setBusy(false); return;
    }
    if (alive.current) router.push(`/ask/${r.data.id}`); else setBusy(false);
  }

  return (
    <div className="ak">
      <div className="ak-head">
        <div className="ak-who">{person}<Caption>{topic ? "2 / 2" : "1 / 2"}</Caption></div>
        <div className="ak-bar" aria-hidden="true"><span data-on /><span data-on={topic ? "" : undefined} /></div>
      </div>
      {!topic ? (
        <div className="ak-body f-in">
          <p className="f-deva" lang="hi">एक सवाल</p>
          <Title size="l" as="h1">What is your question about?</Title>
          <p className="ak-sub">Pick one area. We read the houses, planets and dasha that rule it, for the next twelve months.</p>
          <div className="ak-topics" role="group" aria-label="Topic">
            {TOPICS.map((x) => (
              <button key={x.key} type="button" className="ak-topic" onClick={() => setTopic(x.key)}>
                <span className="ak-topic-deva" lang="hi">{x.deva}</span>
                <b>{x.title}</b>
                <span>{x.what}</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <form className="ak-body f-in" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
          <button type="button" className="ak-chip" onClick={() => { setTopic(null); setGuard(null); }} aria-label={`Topic: ${t!.title}. Change`}>
            <b>{t!.title}</b><span>change</span>
          </button>
          <Title size="l" as="h1">Type your question</Title>
          <p className="ak-sub">One clear question works best. Use nicknames, never full names or numbers.</p>
          <label className="ak-field">
            <textarea id="ask-q" aria-label="Your question" value={text} maxLength={QUESTION_MAX} rows={3} placeholder={t!.examples[0]}
              onChange={(e) => { setText(e.target.value); if (guard) setGuard(null); }} aria-describedby="ask-count" />
            <span id="ask-count" className="ak-count" aria-live="polite">{text.trim().length} / {QUESTION_MAX}</span>
          </label>
          <div className="ak-examples" aria-label="Examples">
            {t!.examples.map((ex) => <button key={ex} type="button" onClick={() => { setText(ex); setGuard(null); }}>{ex}</button>)}
          </div>
          {guard && (
            <div className="ak-guard" role="alert">
              <p><b>{guard.reason}</b></p>
              <p>{guard.reframe}</p>
              {guard.help && <p className="ak-help">{guard.help}</p>}
            </div>
          )}
          {err && <p className="hf-error" role="alert">{err}</p>}
          <Btn type="submit" block glyph="→" busy={busy} disabled={busy || text.trim().length < 8}>Read my chart</Btn>
          <Caption className="ak-fine">Free: the strength of this area and one true line from your chart. The full answer is a one-time unlock.</Caption>
        </form>
      )}
      {busy && <CosmicLoader kind="ask" />}
    </div>
  );
}

/** No sky picked yet: pick one of yours, or add someone (the landing BirthForm), then on to the question. */
export function AskWho({ items, form, base, title, deva, extra = "" }: { items: PersonItem[]; form: boolean; base: "/ask" | "/decide"; title: string; deva: string; extra?: string }) {
  const router = useRouter();
  return (
    <div className="ak duo">
      <div className="ak-head duo-head">
        <p className="f-deva" lang="hi">{deva}</p>
        <Title size="l" as="h1">{title}</Title>
        {!form && <Caption>Pick a sky you made, or add someone new.</Caption>}
      </div>
      {form ? (
        <BirthForm geo={{ city: null, lat: 0, lon: 0, real: false }} title="Whose birth sky?" cta="Next"
          onBack={() => { const to = items.length ? `${base}?pick=1` : base; startNav(to); router.push(to); }}
          onDone={(v) => { startNav(); router.push(`${base}?c=${v.id}${extra}`); }} />
      ) : (
        <PersonList items={items} newHref={`${base}?new=1${extra}`} />
      )}
    </div>
  );
}
