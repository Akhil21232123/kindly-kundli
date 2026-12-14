"use client";
/** Rashi Roast form: who (me / a friend) · birth details · heat level → POST /api/roast → /roast/[id]. */
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Button, Segmented, StickyBar } from "@/components/ds";
import { track } from "@/lib/analytics";
import { emptyPerson, PersonFields, personErrors, toBody, type Person, type PersonErrors } from "./PersonFields";
import { AgeNotice, Err, Notice, Panel, Reassure } from "./ui";
import { useStickyCta } from "./useStickyCta";

const LEVELS = [
  { id: "mild", label: "Mild", note: "Gentle teasing. Safe for the family group." },
  { id: "medium", label: "Medium", note: "Bestie-level honesty." },
  { id: "spicy", label: "Spicy", note: "Cheeky. Still never cruel." },
] as const;
type Level = (typeof LEVELS)[number]["id"];

export default function RoastForm({ from }: { from: { id: string; nick: string } | null }) {
  const router = useRouter();
  const [subject, setSubject] = useState<"self" | "friend">("self");
  const [p, setP] = useState<Person>(emptyPerson);
  const [lvl, setLvl] = useState<Level>("medium");
  const [busy, setBusy] = useState(false);
  const [errs, setErrs] = useState<PersonErrors>({});
  const [err, setErr] = useState<string | null>(null);
  const started = useRef(false);
  const formRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const sticky = useStickyCta(formRef, btnRef);
  const self = subject === "self" || !!from;
  const level = LEVELS.find((l) => l.id === lvl)!;

  function set(next: Person) {
    setP(next);
    if (Object.keys(errs).length) setErrs(personErrors(next));
    if (!started.current) { started.current = true; track("roast_input_started", {}, from?.id); }
  }

  async function submit() {
    setErr(null);
    const e = personErrors(p);
    setErrs(e);
    const first = (["nick", "dob", "city"] as const).find((k) => e[k]);
    if (first) { document.getElementById(`roast-${first}`)?.focus(); return; }
    setBusy(true);
    const r = await fetch("/api/roast", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...toBody(p), intensity: lvl, subject: self ? "self" : "friend", from: from?.id ?? null, consent: true }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setErr(j.error ?? "Something broke. Try again."); setBusy(false); return; }
    router.push(`/roast/${j.id}`);
  }

  const cta = self ? "Roast me, free" : "Roast them, free";
  return (
    <div ref={formRef}>
      <Panel label="FORM RR · RASHI ROAST" id={from ? "YOUR HALF" : "01 PERSON"} className="x-in" style={{ "--d": "200ms" } as React.CSSProperties}>
        {!from && (
          <div className="space-y-2">
            <Segmented<"self" | "friend"> label="Who's getting roasted?" value={subject} onChange={setSubject}
              options={[{ value: "self", label: "Roast me" }, { value: "friend", label: "Roast a friend" }]} />
            {!self && (
              <Notice>Only roast friends who are in on the joke. Better: roast yourself, then send them the link so they enter their own details.</Notice>
            )}
          </div>
        )}

        <PersonFields p={p} set={set} mode={self ? "self" : "other"} idPrefix="roast" errors={errs}
          nickLabel={self ? "Your name or nickname" : "Their nickname"} nickPh={self ? "e.g. Riya" : "e.g. Kabir"} />

        <div className="space-y-2">
          <p className="ds-field__label" id="heat-label">Heat level</p>
          <Segmented<Level> label="Heat level" value={lvl} onChange={setLvl}
            options={LEVELS.map((l) => ({ value: l.id, label: l.label }))} />
          <Notice>{`HEAT ${LEVELS.indexOf(level) + 1}/3 · ${level.note}`}</Notice>
        </div>

        <div className="space-y-3">
          <Button ref={btnRef} variant="primary" size="L" block loading={busy} loadingLabel="Sharpening the roast" onClick={submit}>{cta}</Button>
          <AgeNotice whose={self ? "your" : "their"} />
          <div aria-live="polite">{err && <Err>{err}</Err>}</div>
          <Reassure items={[{ text: "No login" }, { text: "No card" }, { text: "Never caste, religion or looks" }]} />
        </div>
      </Panel>
      <StickyBar visible={sticky} label={cta} loading={busy} onClick={submit} />
    </div>
  );
}
