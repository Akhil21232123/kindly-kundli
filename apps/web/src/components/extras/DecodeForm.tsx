"use client";
/**
 * Kalesh Decoder form. Safety first: the context line + chips are checked with detectCrisis BEFORE any request
 * (and the server re-checks). On a hit: calm SafetyCard with helplines, no jokes, no charge, nothing stored.
 */
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button, Chip, StickyBar, TextInput } from "@/components/ds";
import { track } from "@/lib/analytics";
import { CHIPS, type ChipId } from "@/lib/features/decodeCopy";
import { detectCrisis, type CrisisKind } from "@/lib/features/safety";
import { emptyPerson, PersonFields, personErrors, toBody, type Person, type PersonErrors } from "./PersonFields";
import { SafetyCard } from "./SafetyCard";
import { AgeNotice, Err, Panel, Reassure } from "./ui";
import { useStickyCta } from "./useStickyCta";


export default function DecodeForm({ scan }: { scan: { id: string; a: string; b: string } | null }) {
  const router = useRouter();
  const [a, setA] = useState<Person>(emptyPerson);
  const [b, setB] = useState<Person>(emptyPerson);
  const [useScan, setUseScan] = useState(!!scan);
  const [chips, setChips] = useState<ChipId[]>([]);
  const [context, setContext] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [chipErr, setChipErr] = useState(false);
  const [errA, setErrA] = useState<PersonErrors>({});
  const [errB, setErrB] = useState<PersonErrors>({});
  const [safety, setSafety] = useState<CrisisKind | null>(null);
  const started = useRef(false);
  const formRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const sticky = useStickyCta(formRef, btnRef);

  const begin = () => { if (!started.current) { started.current = true; track("decode_input_started"); } };
  const toggle = (c: ChipId) => {
    begin(); setChipErr(false);
    setChips((xs) => (xs.includes(c) ? xs.filter((x) => x !== c) : xs.length >= 3 ? xs : [...xs, c]));
  };

  function showSafety(kind: CrisisKind) {
    track("decode_safety_shown", { kind });
    setSafety(kind);
  }
  // Bring the support panel into view (on mobile it sits below the hero).
  useEffect(() => {
    if (safety) document.querySelector("[data-safety]")?.scrollIntoView({ block: "start" });
  }, [safety]);

  async function submit() {
    setErr(null);
    // Safety before anything else: no validation nags, no request, no charge.
    const crisis = detectCrisis(context, chips.map((c) => CHIPS.find((x) => x.id === c)?.label).join(" "));
    if (crisis) return showSafety(crisis);
    const ea = useScan ? {} : personErrors(a), eb = useScan ? {} : personErrors(b);
    setErrA(ea); setErrB(eb); setChipErr(!chips.length);
    if (!chips.length) { document.getElementById("kalesh-chips")?.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
    const firstA = (["nick", "dob", "city"] as const).find((k) => ea[k]);
    const firstB = (["nick", "dob", "city"] as const).find((k) => eb[k]);
    if (firstA) { document.getElementById(`dec-a-${firstA}`)?.focus(); return; }
    if (firstB) { document.getElementById(`dec-b-${firstB}`)?.focus(); return; }
    setBusy(true);
    const body = useScan && scan ? { scan: scan.id } : { a: toBody(a), b: toBody(b) };
    const r = await fetch("/api/decode", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...body, chips, context: context.trim() || null, consent: true }),
    });
    const j = await r.json().catch(() => ({}));
    if (j.safety) { setBusy(false); return showSafety(j.safety); }
    if (!r.ok) { setBusy(false); setErr(j.error ?? "Something broke. Try again."); if (r.status === 403) setUseScan(false); return; }
    router.push(`/decode/${j.id}`);
  }

  if (safety) return <SafetyCard kind={safety} onBack={() => { setSafety(null); setContext(""); }} />;

  return (
    <div ref={formRef}>
      <Panel label="FORM KD · KALESH DECODER" id={scan && useScan ? "FROM YOUR CHECK" : "02 PEOPLE"} className="x-in" style={{ "--d": "200ms" } as React.CSSProperties} onChangeCapture={begin}>
        <div id="kalesh-chips" className="space-y-3">
          <p className="ds-field__label">What&apos;s the kalesh? Pick up to 3 <span className="x-mono x-muted">({chips.length}/3)</span></p>
          <div className="ds-chips" role="group" aria-label="What's going on? Pick up to 3">
            {CHIPS.map((c) => (
              <Chip key={c.id} aria-pressed={chips.includes(c.id)} className={chips.includes(c.id) ? "is-on" : ""}
                onClick={() => toggle(c.id)} disabled={!chips.includes(c.id) && chips.length >= 3}>
                {c.label}
              </Chip>
            ))}
          </div>
          <div aria-live="polite">{chipErr && <Err>Pick what&apos;s going on (at least one).</Err>}</div>
        </div>

        <TextInput id="dec-context" label="One line of context (optional)" placeholder="e.g. fight over momos" maxLength={140} value={context}
          helper="Never saved. We only read it to keep you safe." autoComplete="off" onChange={(e) => setContext(e.target.value)} />

        {scan && useScan ? (
          <div className="flex items-center justify-between gap-3 border-y border-ink py-3">
            <div className="min-w-0">
              <p className="x-label">Using your check</p>
              <p className="x-h3 mt-1 truncate">{scan.a} × {scan.b}</p>
            </div>
            <Button variant="tertiary" onClick={() => setUseScan(false)}>Enter new</Button>
          </div>
        ) : (
          <>
            <fieldset className="space-y-4">
              <legend className="x-label mb-3">A · You</legend>
              <PersonFields p={a} set={(p) => { setA(p); if (Object.keys(errA).length) setErrA(personErrors(p)); }} mode="self" idPrefix="dec-a" errors={errA} />
            </fieldset>
            <div className="border-t border-ink pt-6"><fieldset className="space-y-4">
              <legend className="x-label mb-3">B · Your person</legend>
              <PersonFields p={b} set={(p) => { setB(p); if (Object.keys(errB).length) setErrB(personErrors(p)); }} mode="other" idPrefix="dec-b" errors={errB}
                nickLabel="Their nickname" nickPh="e.g. Arjun" />
            </fieldset></div>
          </>
        )}

        <div className="space-y-3">
          <Button ref={btnRef} variant="primary" size="L" block loading={busy} loadingLabel="Reading today's sky" onClick={submit}>Decode it, free</Button>
          <AgeNotice />
          <div aria-live="polite">{err && <Err>{err}</Err>}</div>
          <Reassure items={[{ text: "No login" }, { text: "No card" }, { text: "Both charts + today's sky" }]} />
        </div>
      </Panel>
      <StickyBar visible={sticky} label="Decode it, free" loading={busy} onClick={submit} />
    </div>
  );
}
